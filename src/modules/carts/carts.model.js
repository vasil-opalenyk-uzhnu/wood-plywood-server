import { Schema, model } from "mongoose";

const cartItemSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'users',
        required: true,
    },
    productId: {
        type: Schema.Types.ObjectId,
        ref: 'products',
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: { validator: Number.isInteger, message: 'invalidQuantity' },
    },
}, { timestamps: true });

cartItemSchema.index({ userId: 1, productId: 1 }, { unique: true });

export const cartItems = model('cart_items', cartItemSchema);