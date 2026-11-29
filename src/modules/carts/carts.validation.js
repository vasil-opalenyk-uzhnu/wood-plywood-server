import mongoose from 'mongoose';
import { body, param } from 'express-validator';

import { MAX_QUANTITY } from './carts.service.js';

const isObjectId = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);

const quantityRule = () => body('quantity')
    .isInt({ min: 1, max: MAX_QUANTITY }).withMessage('invalidQuantity')
    .toInt();

export const addItemRules = [
    body('productId').custom(isObjectId).withMessage('invalidProductId'),
    quantityRule(),
];

export const setQuantityRules = [
    param('productId').isMongoId().withMessage('invalidProductId'),
    quantityRule(),
];

export const productIdParam = [
    param('productId').isMongoId().withMessage('invalidProductId'),
];