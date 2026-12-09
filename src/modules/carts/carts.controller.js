import { matchedData } from 'express-validator';

import { cartsService } from './carts.service.js';

import { toCartResponse } from '../../common/dto/cartResponse.dto.js';

const body = (req) => matchedData(req, { locations: ['body'] });
const params = (req) => matchedData(req, { locations: ['params'] });

const sendCart = async (req, res) => {
    const lines = await cartsService.getCart(req.user.id);

    return res.json(toCartResponse(lines, req.locale));
};

class CartsController {
    async getCart(req, res) {
        return sendCart(req, res);
    }

    async getCartCount(req, res) {
        const count = await cartsService.getCartCount(req.user.id);

        res.status(200).json({ count });
    }

    async addItem(req, res) {
        const { productId, quantity } = body(req);
        await cartsService.addItem(req.user.id, productId, quantity);

        return sendCart(req, res);
    }

    async setQuantity(req, res) {
        const { productId } = params(req);
        const { quantity } = body(req);
        await cartsService.setQuantity(req.user.id, productId, quantity);

        return sendCart(req, res);
    }

    async removeItem(req, res) {
        const { productId } = params(req);
        await cartsService.removeItem(req.user.id, productId);

        return sendCart(req, res);
    }

    async clear(req, res) {
        await cartsService.clear(req.user.id);

        return sendCart(req, res);
    }
}

export const cartsController = new CartsController();
