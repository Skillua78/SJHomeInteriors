/** GET /<category> - a category page (see server/categoryPage.js). */
import { serveCategoryPage } from '../server/categoryPage.js';

export const onRequestGet = serveCategoryPage;
