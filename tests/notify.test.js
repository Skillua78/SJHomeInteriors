import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    birdHost,
    sendEmail,
    later,
    customerConfirmationEmail,
    shopOrderAlertEmail,
    statusUpdateEmail,
    shopEnquiryAlertEmail,
    notifyOrderPlaced,
} from '../server/notify.js';

const order = {
    id: 'SJH-ABC12345',
    customer_name: 'Jane <b>Smith</b>',
    customer_email: 'jane@customer.co.uk',
    customer_phone: '07700 900123',
    delivery_address: '1 High Street',
    city: 'Maltby',
    postcode: 'S66 8JE',
    delivery_method: 'delivery',
    payment_method: 'bacs',
    payment_status: 'unpaid',
    items_json: JSON.stringify([{ name: 'Ghent Corner Sofa', label: 'Grey • Facing: Left hand facing', qty: 1, unitPence: 119900 }]),
    delivery_pence: 5000,
    assembly_pence: 0,
    total_pence: 124900,
};
const contact = { phone: '07830 141250', address: '62 High Street, Maltby' };

afterEach(() => vi.unstubAllGlobals());

function stubFetch(response = { ok: true, status: 202, json: async () => ({ id: 'em_1' }), text: async () => '' }) {
    const fetch = vi.fn(async () => response);
    vi.stubGlobal('fetch', fetch);
    return fetch;
}

describe('sending through Bird', () => {
    it('picks the region from the key', () => {
        expect(birdHost('bk_eu1_abc')).toBe('https://eu1.platform.bird.com');
        expect(birdHost('bk_us1_abc')).toBe('https://us1.platform.bird.com');
    });

    it('sends a transactional email with no tracking and a retry-safe key', async () => {
        const fetch = stubFetch();
        const env = { BIRD_API_KEY: 'bk_eu1_x' };
        const result = await sendEmail(env, { to: 'a@b.co.uk', subject: 'Hi', html: '<p>Hi</p>', text: 'Hi', key: 'k1' });
        expect(result).toEqual({ ok: true, id: 'em_1' });
        const [url, init] = fetch.mock.calls[0];
        expect(url).toBe('https://eu1.platform.bird.com/v1/email/messages');
        expect(init.headers).toMatchObject({ Authorization: 'Bearer bk_eu1_x', 'Idempotency-Key': 'k1' });
        const body = JSON.parse(init.body);
        expect(body).toMatchObject({ category: 'transactional', track_opens: false, track_clicks: false, to: ['a@b.co.uk'] });
        expect(body.from).toContain('@sjhomeinteriors.co.uk');
    });

    it('does nothing without a key, and never throws when Bird fails', async () => {
        const fetch = stubFetch();
        expect(await sendEmail({}, { to: 'a@b.co.uk', subject: 'x' })).toMatchObject({ skipped: 'not configured' });
        expect(fetch).not.toHaveBeenCalled();

        vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(await sendEmail({ BIRD_API_KEY: 'k' }, { to: 'a@b.co.uk', subject: 'x' })).toMatchObject({ ok: false });
        stubFetch({ ok: false, status: 422, text: async () => 'domain not verified' });
        expect(await sendEmail({ BIRD_API_KEY: 'k' }, { to: 'a@b.co.uk', subject: 'x' })).toMatchObject({ error: 'HTTP 422' });
        await expect(later(undefined, Promise.reject(new Error('boom')))).resolves.toBeUndefined();
        err.mockRestore();
    });

    it('emails both the customer and the shop for a new order', async () => {
        const fetch = stubFetch();
        await notifyOrderPlaced({ BIRD_API_KEY: 'bk_eu1_x' }, order, { email: 'info@shop.co.uk', ...contact });
        const sent = fetch.mock.calls.map(([, init]) => JSON.parse(init.body));
        expect(sent.map((m) => m.to[0]).sort()).toEqual(['info@shop.co.uk', 'jane@customer.co.uk']);
        expect(sent.find((m) => m.to[0] === 'info@shop.co.uk').reply_to).toEqual(['jane@customer.co.uk']);
        expect(fetch.mock.calls.map(([, init]) => init.headers['Idempotency-Key']).sort()).toEqual([
            'order-SJH-ABC12345-confirmation',
            'order-SJH-ABC12345-shop-alert',
        ]);
    });
});

describe('email content', () => {
    it('lists the order, escapes customer text and gives bank details for a transfer', () => {
        const email = customerConfirmationEmail(order, {
            contact,
            bank: { accountName: 'S&J', sortCode: '12-34-56', accountNumber: '12345678' },
        });
        expect(email.subject).toBe('Your S&J Home Interiors order SJH-ABC12345');
        expect(email.html).toContain('Ghent Corner Sofa');
        expect(email.html).toContain('Facing: Left hand facing');
        expect(email.html).toContain('£1,249.00');
        expect(email.html).toContain('12345678');
        expect(email.html).not.toContain('<b>Smith');
        expect(email.text).toContain('Delivery: £50.00');
    });

    it('alerts the shop with the customer details', () => {
        const email = shopOrderAlertEmail(order);
        expect(email.subject).toBe('New order SJH-ABC12345 – £1,249.00 (Bank transfer)');
        expect(email.text).toContain('Phone: 07700 900123');
    });

    it('only tells the customer about dispatch and completion', () => {
        expect(statusUpdateEmail(order, 'DISPATCHED', { contact }).subject).toContain('on its way');
        expect(statusUpdateEmail({ ...order, delivery_method: 'collection' }, 'DISPATCHED', { contact }).subject).toContain(
            'ready to collect'
        );
        expect(statusUpdateEmail(order, 'COMPLETED', { contact })).not.toBeNull();
        expect(statusUpdateEmail(order, 'CANCELLED', { contact })).toBeNull();
        expect(statusUpdateEmail(order, 'PENDING_DISPATCH', { contact })).toBeNull();
    });

    it('forwards enquiries safely', () => {
        const email = shopEnquiryAlertEmail({ kind: 'contact', name: 'Sam', email: 's@x.co.uk', subject: 'Sofa', body: 'Hi <script>' });
        expect(email.subject).toBe('New enquiry from Sam: Sofa');
        expect(email.html).toContain('Hi &lt;script&gt;');
    });
});
