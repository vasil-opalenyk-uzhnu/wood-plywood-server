import { toFileResponse } from './fileResponse.dto.js';

import { kopecksToHryvnias } from '../../modules/products/utils/price.js';
import { localizationService } from '../../modules/localization/localization.service.js';
import { SUPPORTED_LOCALES } from '../../modules/localization/localization.config.js';

const toLocalizedMap = (value) => (value
    ? Object.fromEntries(SUPPORTED_LOCALES.map(locale => [locale, value[locale] ?? null]))
    : null
);

const toImages = (product) => (product.images ?? [])
    .filter((file) => file && file.path)
    .map(toFileResponse);

const baseResponse = (product) => ({
    id: String(product._id ?? product.id),
    slug: product.slug,
    categoryId: String(product.categoryId),
    price: kopecksToHryvnias(product.price),
    stock: product.stock,
    ratingAverage: product.ratingAverage,
    reviewsCount: product.reviewsCount,
    createdAt: product.createdAt,
});

export const toProductResponse = (product, locale) => {
    if(!product) return null;

    const images = toImages(product);

    return {
        ...baseResponse(product),
        title: localizationService.pick(product.title, locale),
        description: localizationService.pick(product.description, locale),
        image: images[0] ? images[0] : null,
    }
}

export const toProductSingleResponse = (product, locale) => {
    if (!product) return null;

    const images = toImages(product);

    return {
        ...baseResponse(product),
        title: localizationService.pick(product.title, locale),
        description: localizationService.pick(product.description, locale),
        specifications: (product.specifications ?? []).map((specification) => ({
            label: localizationService.pick(specification.label, locale),
            value: localizationService.pick(specification.value, locale),
        })),
        images: images,
    };
};

export const toProductAdminResponse = (product) => {
    if (!product) return null;

    return {
        ...baseResponse(product),
        title: toLocalizedMap(product.title),
        description: toLocalizedMap(product.description),
        specifications: (product.specifications ?? []).map((specification) => ({
            label: toLocalizedMap(specification.label),
            value: toLocalizedMap(specification.value),
        })),
        updatedAt: product.updatedAt,
    };
};