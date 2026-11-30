import { products } from "./products.model.js";

import { hryvniasToKopecks, kopecksToHryvnias } from './utils/price.js';

import { categoriesService } from '../categories/categories.service.js';
import { filesService } from '../files/files.service.js';
import { FilesType } from '../files/files.type.js';

import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/AppError.js';

const DEFAULT_LIMIT = 12;

const SORT_FIELDS = {
    popularity: 'reviewsCount',
    price: 'price',
    createdAt: 'createdAt',
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const uniqueIds = (ids) => [...new Set(ids.map(String))];

const hasValue = (object) => Boolean(object) && Object.values(object).some((value) => value !== undefined);

class ProductsService {
    findById(id) {
        return products.findById(id);
    }

    findBySlug(slug) {
        return products.findOne({ slug });
    }

    async getById(id) {
        const product = await products.findById(id).populate('images');

        if(!product) {
            throw new NotFoundError('productNotExist');
        }

        return product;
    }

    async getBySlug(slug) {
        const product = await products.findOne({ slug }).populate('images');

        if(!product) {
            throw new NotFoundError('productNotExist');
        }

        return product;
    }

    existsInCategory(categoryId) {
        return products.exists({ categoryId });
    }

    async resolveCategoryIds(slugs) {
        const { nodes } = await categoriesService.buildTree();
    
        const ids = new Map();
        const collect = (node) => {
            ids.set(String(node._id), node._id);
            node.children.forEach(collect);
        };

        for (const node of nodes.values()) {
            if (slugs.includes(node.slug)) collect(node);
        }

        return [...ids.values()];
    }

    async list({ search, category, minPrice, maxPrice, sortBy = 'createdAt', order = 'desc', page = 1, limit = DEFAULT_LIMIT } = {}) {
        const filter = {};

        if(search) {
            const regex = escapeRegex(search);
            filter.$or = [
                { 'title.uk': { $regex: regex, $options: 'i' } },
                { 'title.en': { $regex: regex, $options: 'i' } },
            ];
        }

        if(category?.length) {
            const categoryIds = await this.resolveCategoryIds(category);

            if(!categoryIds.length) {
                return { items: [], page, limit, total: 0, totalPages: 0 };
            }

            filter.categoryId = { $in: categoryIds };
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};
            if (minPrice !== undefined) filter.price.$gte = hryvniasToKopecks(minPrice);
            if (maxPrice !== undefined) filter.price.$lte = hryvniasToKopecks(maxPrice);
        }

        const direction = order === 'asc' ? 1 : -1;
        const sort = { [SORT_FIELDS[sortBy]]: direction, _id: direction };

        const [items, total, facets] = await Promise.all([
            products.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('images'),
            products.countDocuments(filter),
            this.getFacets(filter),
        ])

        return { items, page, limit, total, facets, totalPages: Math.ceil(total / limit) };
    }

    async create(createProductDto, userId) {
        if(await products.exists({ slug: createProductDto.slug })) {
            throw new ConflictError('slugAlreadyExists');
        }

        await this.assertCategoryExists(createProductDto.categoryId);
        
        const images = uniqueIds(createProductDto.images ?? []);
        
        if (images.length) {
            await this.assertImages(images);
            await filesService.confirm(images, userId);
        }
        
        let product;
        
        try{
            product = await products.create({
                title: createProductDto.title,
                description: hasValue(createProductDto.description) ? createProductDto.description : undefined,
                slug: createProductDto.slug,
                categoryId: createProductDto.categoryId,
                price: hryvniasToKopecks(createProductDto.price),
                stock: createProductDto.stock ?? 0,
                images,
                specifications: createProductDto.specifications ?? [],
            });
        }catch(e) {
            if (!ids.length) return;
            
            await filesService.release(ids, userId)
                .catch((err) => console.error('Files release failed:', ids, err.message));

            throw e;
        }
        
        return this.getById(product.id);
    }

    async update(id, updateProductDto, userId) {
        const product = await products.findById(id);
        if (!product) throw new NotFoundError('productNotExist');

        if (updateProductDto.slug && updateProductDto.slug !== product.slug) {
            if (await products.exists({ slug: updateProductDto.slug, _id: { $ne: id } })) {
                throw new ConflictError('slugAlreadyExists');
            }
            product.slug = updateProductDto.slug;
        }

        if (updateProductDto.categoryId && String(updateProductDto.categoryId) !== String(product.categoryId)) {
            await this.assertCategoryExists(updateProductDto.categoryId);
            product.categoryId = updateProductDto.categoryId;
        }

        if (hasValue(updateProductDto.title)) {
            product.title = updateProductDto.title;
        }

        if (updateProductDto.description === null) {
            product.description = undefined;
        } else if (hasValue(updateProductDto.description)) {
            product.description = updateProductDto.description;
        }

        if (updateProductDto.price) {
            product.price = hryvniasToKopecks(updateProductDto.price);
        }
        
        if (updateProductDto.stock) {
            product.stock = updateProductDto.stock;
        }
        
        if (updateProductDto.specifications) {
            product.specifications = updateProductDto.specifications;
        }

        let added = [];
        let removed = [];
        
        if (updateProductDto.images) {
            const next = uniqueIds(updateProductDto.images);
            const previous = product.images.map(String);
        
            added = next.filter((fileId) => !previous.includes(fileId));
            removed = previous.filter((fileId) => !next.includes(fileId));
        
            if (added.length) {
                await this.assertImages(added);
                await filesService.confirm(added, userId);
            }
        
            product.images = next;
        }
        
        try {
            await product.save();
        } catch (err) {
            if (!ids.length) return;
            
            await filesService.release(ids, userId)
                .catch((err) => console.error('Files release failed:', ids, err.message));
                
            throw err;
        }

        await this.detachFiles(removed);

        return this.getById(id);
    }

    async delete(id) {
        const product = await products.findById(id);
        if (!product) throw new NotFoundError('productNotExist');
    
        await product.deleteOne();
        await this.detachFiles(product.images.map(String));
    }

    async assertCategoryExists(categoryId) {
        if (!await categoriesService.findById(categoryId)) {
            throw new NotFoundError('categoryNotExist');
        }
    }
    
    async assertImages(ids) {
        const files = await filesService.findByIds(ids);
    
        if (files.length !== ids.length) {
            throw new NotFoundError('fileNotExist');
        }
    
        if (files.some((file) => file.type !== FilesType.image)) {
            throw new BadRequestError('invalidFileType');
        }
    }

    async getFacets(filter) {
        const facetFilter = { ...filter };
        delete facetFilter.price;

        const categoryFilter = { ...facetFilter };
        delete categoryFilter.categoryId;

        const [price, categories] = await Promise.all([
            products.aggregate([
                { $match: facetFilter },
                {
                    $group: {
                        _id: null,
                        min: { $min: '$price' },
                        max: { $max: '$price' },
                    },
                },
            ]),

            products.aggregate([
                { $match: categoryFilter },
                {
                    $group: {
                        _id: '$categoryId',
                    },
                },
                {
                    $lookup: {
                        from: 'categories',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'category',
                    },
                },
                { $unwind: '$category' },
                {
                    $replaceRoot: {
                        newRoot: '$category',
                    },
                },
            ]),
        ]);

        return {
            price: price[0]
                ? { min: price[0].min, max: price[0].max }
                : { min: null, max: null },

            categories,
        };
    }

    async detachFiles(ids) {
        if (!ids.length) return;
    
        const files = await filesService.findByIds(ids);
    
        const byOwner = new Map();
        for (const file of files) {
            const key = String(file.ownerId);
            byOwner.set(key, [...(byOwner.get(key) ?? []), file._id]);
        }
    
        for (const [ownerId, fileIds] of byOwner) {
            await filesService.detach(fileIds, ownerId)
                .catch((err) => console.error('Files detach failed:', fileIds, err.message));
        }
    }
}

export const productsService = new ProductsService();