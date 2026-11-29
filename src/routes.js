import { Router } from "express";

import filesRouter from './modules/files/files.router.js';
import sessionsRouter from './modules/sessions/sessions.router.js';
import authRouter from './modules/auth/auth.router.js';
import authGoogleRouter from './modules/auth-google/auth-google.router.js';
import usersRouter from './modules/users/users.router.js';
import categoriesRouter from './modules/categories/categories.router.js';
import categoriesAdminRouter from './modules/categories/categories.admin.router.js';
import productsRouter from './modules/products/products.router.js';
import productsAdminRouter from './modules/products/products.admin.router.js';
import cartsRouter from './modules/carts/carts.router.js';

const router = Router();

router.use('/files', filesRouter);
router.use('/sessions', sessionsRouter);
router.use('/auth', authRouter);
router.use('/auth', authGoogleRouter);
router.use('/users', usersRouter);

router.use('/admin/categories', categoriesAdminRouter);
router.use('/categories', categoriesRouter);

router.use('/admin/products', productsAdminRouter);
router.use('/products', productsRouter);

router.use('/carts', cartsRouter);

export default router;