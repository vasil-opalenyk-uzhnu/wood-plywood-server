import { Schema, model } from "mongoose";

import { localizedString } from '../localization/localization.schema.js';

const specificationSchema = new Schema({
    label: localizedString({ required: true, maxlength: 100 }),
    value: localizedString({ required: true, maxlength: 200 }),
}, { _id: false });

const productSchema = new Schema({
    title: localizedString({ required: true }),
    description: localizedString({ maxlength: 5000 }),
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    categoryId: {
        type: Schema.Types.ObjectId,
        ref: 'categories',
        required: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
        validate: { validator: Number.isInteger, message: 'invalidPrice' },
    },
    stock: {
        type: Number,
        default: 0,
        min: 0,
        validate: { validator: Number.isInteger, message: 'invalidStock' },
    },
    images: {
        type: [{ type: Schema.Types.ObjectId, ref: 'files' }],
        default: [],
    },
    specifications: {
        type: [specificationSchema],
        default: [],
    },
    ratingSum: { type: Number, default: 0, min: 0 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    ratingAverage: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

productSchema.index({ categoryId: 1, price: 1 });
productSchema.index({ price: 1, _id: 1 });
productSchema.index({ reviewsCount: -1, _id: 1 });
productSchema.index({ createdAt: -1, _id: 1 });

export const products = model('products', productSchema);