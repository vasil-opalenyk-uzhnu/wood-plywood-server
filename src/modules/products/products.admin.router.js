import { Router } from 'express';

import { productsController } from './products.controller.js';
import { createProductRules, updateProductRules, listProductsRules, idParam } from './products.validation.js';

import { auth, requireActiveUser, requireRole } from '../auth/auth.middleware.js';
import { UsersRoles } from '../users/users.roles.js';

import { validate } from '../../common/middlewares/validate.js';
import { limiter } from '../../common/middlewares/rateLimit.js';

const router = new Router();

router.use(auth, requireActiveUser, requireRole(UsersRoles.owner, UsersRoles.employee));

router.get('/', validate(listProductsRules), productsController.adminList);
router.get('/:id', validate(idParam), productsController.adminGet);
router.post('/', limiter(60), validate(createProductRules), productsController.create);
router.patch('/:id', limiter(60), validate([...idParam, ...updateProductRules]), productsController.update);
router.delete('/:id', limiter(60), validate(idParam), productsController.delete);

export default router;