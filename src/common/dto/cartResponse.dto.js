import { toFileResponse } from './fileResponse.dto.js';

import { kopecksToHryvnias } from '../../modules/products/utils/price.js';
import { localizationService } from '../../modules/localization/localization.service.js';

export const toCartResponse = (lines, locale) => {
    let totalKopecks = 0;
    let totalQuantity = 0;

    const items = lines.map(({ quantity, product }) => {
        const available = product.stock >= quantity;
        const subtotalKopecks = product.price * quantity;

        if (available) {
            totalKopecks += subtotalKopecks;
            totalQuantity += quantity;
        }

        const mainImage = (product.images ?? []).find((file) => file && file.path);

        return {
            productId: String(product._id ?? product.id),
            slug: product.slug,
            title: localizationService.pick(product.title, locale),
            image: mainImage ? toFileResponse(mainImage) : null,
            price: kopecksToHryvnias(product.price),
            quantity,
            stock: product.stock,
            subtotal: kopecksToHryvnias(subtotalKopecks),
            available,
        };
    });

    return {
        items,
        totalQuantity,
        total: kopecksToHryvnias(totalKopecks),
    };
};
