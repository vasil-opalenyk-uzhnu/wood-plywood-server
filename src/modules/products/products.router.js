import { Router } from 'express';

import { productsController } from './products.controller.js';
import { listProductsRules, slugParam } from './products.validation.js';

import { resolveLocale } from '../localization/localization.middleware.js';

import { validate } from '../../common/middlewares/validate.js';

const router = new Router();

router.use(resolveLocale);

router.get('/', validate(listProductsRules), productsController.list);
router.get('/:slug', validate(slugParam), productsController.getBySlug);

export default router;