/** GET /<category>/<subcategory> - a subcategory page (see server/categoryPage.js). */
import { serveCategoryPage } from '../../server/categoryPage.js';

export const onRequestGet = serveCategoryPage;
