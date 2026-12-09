import mongoose from 'mongoose';

import { cartItems } from './carts.model.js';

import { products } from '../products/products.model.js';
import { productsService } from '../products/products.service.js';

import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/AppError.js';

export const MAX_QUANTITY = 99;

const DUPLICATE_KEY = 11000;

class CartsService {
    async getCart(userId) {
        const items = await cartItems.find({ userId }).sort({ createdAt: 1, _id: 1 });
        if(!items.length) return [];

        const found = await products.find({ _id: { $in: items.map(item => item.productId) } }).populate('images');
        const productsById = new Map(found.map((product) => [String(product._id), product]));

        const orphaned = items.filter((item) => !productsById.has(String(item.productId)));
        if (orphaned.length) {
            await cartItems.deleteMany({ _id: { $in: orphaned.map((item) => item._id) } });
        }

        return items
            .filter((item) => productsById.has(String(item.productId)))
            .map((item) => ({ quantity: item.quantity, product: productsById.get(String(item.productId)) }));
    }

    async getCartCount(userId) {
        const result = await cartItems.aggregate([
            {
                $match: {
                    userId: new mongoose.Types.ObjectId(userId),
                },
            },
            {
                $group: {
                    _id: null,
                    count: { $sum: '$quantity' },
                },
            },
        ]);

        return result[0]?.count ?? 0;
    }

    async addItem(userId, productId, quantity) {
        const product = await productsService.getById(productId);
        const max = Math.min(product.stock, MAX_QUANTITY);

        if(quantity > max) throw this.limitError(product);

        try {
            await cartItems.findOneAndUpdate(
                { userId, productId, quantity: { $lte: max - quantity } },
                { $inc: { quantity } },
                { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
            );
        }catch(e) {
            if (e.code === DUPLICATE_KEY) throw this.limitError(product);
            throw e;
        }
    }

    async setQuantity(userId, productId, quantity) {
        const product = await productsService.getById(productId);
        const max = Math.min(product.stock, MAX_QUANTITY);
 
        if (quantity > max) throw this.limitError(product);
 
        const item = await cartItems.findOneAndUpdate(
            { userId, productId },
            { $set: { quantity } },
            { returnDocument: 'after' },
        );
 
        if (!item) throw new NotFoundError('cartItemNotExist');
    }

    async removeItem(userId, productId) {
        const { deletedCount } = await cartItems.deleteOne({ userId, productId });
 
        if (!deletedCount) throw new NotFoundError('cartItemNotExist');
    }

    async clear(userId) {
        await cartItems.deleteMany({ userId });
    }

    limitError(product) {
        return product.stock <= MAX_QUANTITY
            ? new ConflictError('insufficientStock')
            : new BadRequestError('quantityLimitExceeded');
    }
}

export const cartsService = new CartsService();