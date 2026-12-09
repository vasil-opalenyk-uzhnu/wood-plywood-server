import { Router } from 'express';

import { cartsController } from './carts.controller.js';
import { addItemRules, setQuantityRules, productIdParam } from './carts.validation.js';

import { auth, requireActiveUser } from '../auth/auth.middleware.js';
import { resolveLocale } from '../localization/localization.middleware.js';

import { validate } from '../../common/middlewares/validate.js';
import { limiter } from '../../common/middlewares/rateLimit.js';

const router = new Router();

router.use(auth, requireActiveUser, resolveLocale);

router.get('/', cartsController.getCart);
router.get('/items/count', cartsController.getCartCount);
router.post('/items', limiter(200), validate(addItemRules), cartsController.addItem);
router.patch('/items/:productId', limiter(200), validate(setQuantityRules), cartsController.setQuantity);
router.delete('/items/:productId', limiter(200), validate(productIdParam), cartsController.removeItem);
router.delete('/', limiter(60), cartsController.clear);

export default router;