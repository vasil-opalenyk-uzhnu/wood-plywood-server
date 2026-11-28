import mongoose from 'mongoose';
import { body, param, query } from 'express-validator';

import { localizedStringRules } from '../localization/localization.validation.js';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const MAX_PRICE = 10_000_000;
const MAX_STOCK = 1_000_000;
const MAX_IMAGES = 10;
const MAX_SPECIFICATIONS = 20;
const MAX_PAGE_SIZE = 50;

const isObjectId = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);

const optionalIf = (chain, partial) => (partial ? chain.optional() : chain);

const slugRule = ({ partial = false } = {}) => optionalIf(body('slug'), partial)
    .isString().withMessage('invalidSlug')
    .bail()
    .trim()
    .toLowerCase()
    .isLength({ min: 1, max: 100 }).withMessage('invalidSlug')
    .matches(SLUG_REGEX).withMessage('invalidSlug');

const categoryIdRule = ({ partial = false } = {}) => optionalIf(body('categoryId'), partial)
    .custom(isObjectId).withMessage('invalidCategoryId');

const priceRule = ({ partial = false } = {}) => optionalIf(body('price'), partial)
    .custom((value) => typeof value === 'number'
        && Number.isFinite(value)
        && value >= 0
        && value <= MAX_PRICE
        && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6)
    .withMessage('invalidPrice');

const stockRule = () => body('stock')
    .optional()
    .isInt({ min: 0, max: MAX_STOCK }).withMessage('invalidStock')
    .toInt();

const imagesRules = () => [
    body('images')
        .optional()
        .isArray({ max: MAX_IMAGES }).withMessage('invalidImages')
        .bail()
        .custom((value) => new Set(value).size === value.length).withMessage('duplicateImages'),
    body('images.*').custom(isObjectId).withMessage('invalidImages'),
];

const specificationsRules = () => [
    body('specifications')
        .optional()
        .isArray({ max: MAX_SPECIFICATIONS }).withMessage('invalidSpecifications'),
    ...localizedStringRules('specifications.*.label', { message: 'invalidSpecifications', max: 100 }),
    ...localizedStringRules('specifications.*.value', { message: 'invalidSpecifications', max: 200 }),
];

export const createProductRules = [
    ...localizedStringRules('title', { message: 'invalidTitle', max: 100 }),
    ...localizedStringRules('description', { message: 'invalidDescription', presence: 'optional', nullable: true, max: 5000 }),
    slugRule(),
    categoryIdRule(),
    priceRule(),
    stockRule(),
    ...imagesRules(),
    ...specificationsRules(),
];

export const updateProductRules = [
    ...localizedStringRules('title', { message: 'invalidTitle', presence: 'optional', max: 100 }),
    ...localizedStringRules('description', { message: 'invalidDescription', presence: 'optional', nullable: true, max: 5000 }),
    slugRule({ partial: true }),
    categoryIdRule({ partial: true }),
    priceRule({ partial: true }),
    stockRule(),
    ...imagesRules(),
    ...specificationsRules(),
];

export const listProductsRules = [
    query('search').optional().isString().trim().isLength({ max: 100 }).withMessage('invalidSearch'),
    query('category')
        .optional()
        .isString().withMessage('invalidCategory')
        .bail()
        .customSanitizer((value) => value.split(',').map((slug) => slug.trim().toLowerCase()).filter(Boolean))
        .custom((slugs) => slugs.length <= 10 && slugs.every((slug) => SLUG_REGEX.test(slug)))
        .withMessage('invalidCategory'),
    query('minPrice').optional().isFloat({ min: 0, max: MAX_PRICE }).withMessage('invalidPrice').toFloat(),
    query('maxPrice').optional().isFloat({ min: 0, max: MAX_PRICE }).withMessage('invalidPrice').toFloat(),
    query('maxPrice')
        .custom((maxPrice, { req }) => req.query.minPrice === undefined
            || req.query.maxPrice === undefined
            || Number(req.query.minPrice) <= Number(maxPrice))
        .withMessage('invalidPriceRange'),
    query('sortBy').optional().isIn(['popularity', 'price', 'createdAt']).withMessage('invalidSortBy'),
    query('order').optional().isIn(['asc', 'desc']).withMessage('invalidOrder'),
    query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('invalidPage').toInt(),
    query('limit').optional().isInt({ min: 1, max: MAX_PAGE_SIZE }).withMessage('invalidLimit').toInt(),
];

export const idParam = [
    param('id').isMongoId().withMessage('invalidId'),
];

export const slugParam = [
    param('slug').trim().toLowerCase().matches(SLUG_REGEX).withMessage('invalidSlug'),
];