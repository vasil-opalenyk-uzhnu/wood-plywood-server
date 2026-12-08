import { matchedData } from 'express-validator';

import { productsService } from './products.service.js';

import { categoriesService } from '../categories/categories.service.js';

import { toProductResponse, toProductSingleResponse, toProductAdminResponse } from '../../common/dto/productResponce.dto.js';
import { toCategoryResponse } from '../../common/dto/categoryResponse.dto.js';

const body = (req) => matchedData(req, { locations: ['body'] });
const queryParams = (req) => matchedData(req, { locations: ['query'] });
const params = (req) => matchedData(req, { locations: ['params'] });

const toPage = ({ items, page, limit, total, totalPages, facets }, toResponse) => ({
    items: items.map(toResponse),
    page,
    limit,
    total,
    totalPages,
    facets: {
        ...facets,
        categories: facets?.categories?.map(toCategoryResponse)
    },
});

class ProductsController {
    // -- public --
    async list(req, res) {
        const result = await productsService.list(queryParams(req));

        return res.json(toPage(result, (product) => toProductResponse(product, req.locale)));
    }

    async getBySlug(req, res) {
        const { slug } = params(req);
        const [product, categoriesTree] = await Promise.all([
            productsService.getBySlug(slug),
            categoriesService.getTree(req.locale),
        ]);

        return res.json({
            product: toProductSingleResponse(product, req.locale),
            categories: categoriesTree.map((node) => toCategoryResponse(node, req.locale)),
        });
    }

    // -- admin --
    async adminList(req, res) {
        const result = await productsService.list(queryParams(req));
    
        return res.json(toPage(result, toProductAdminResponse));
    }
    
    async adminGet(req, res) {
        const product = await productsService.getById(req.params.id);
    
        return res.json({ product: toProductAdminResponse(product) });
    }
    
    async create(req, res) {
        const product = await productsService.create(body(req), req.user.id);
    
        return res.status(201).json({ message: 'Product created successfully', product: toProductAdminResponse(product) });
    }
    
    async update(req, res) {
        const product = await productsService.update(req.params.id, body(req), req.user.id);
    
        return res.json({ product: toProductAdminResponse(product) });
    }
    
    async delete(req, res) {
        await productsService.delete(req.params.id);
    
        return res.json({ message: 'Product deleted successfully' });
    }
}

export const productsController = new ProductsController();