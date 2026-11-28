import { body } from 'express-validator';

import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './localization.config.js';

const otherLocales = SUPPORTED_LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

export const localizedStringRules = (field, { message, presence = 'required', nullable = false, max = 100 } = {}) => {
    const required = presence === 'required';

    let root;
    let defaultLocale;

    if (required) {
        root = body(field).isObject().withMessage(message);
        defaultLocale = body(`${field}.${DEFAULT_LOCALE}`);
    } else {
        const isValid = (value) => isPlainObject(value) && DEFAULT_LOCALE in value;

        root = nullable
            ? body(field).custom((value) => value == null || isValid(value)).withMessage(message)
            : body(field).optional().custom(isValid).withMessage(message);

        defaultLocale = body(`${field}.${DEFAULT_LOCALE}`).optional();
    }

    return [
        root,
        defaultLocale
            .isString().withMessage(message)
            .bail()
            .trim()
            .isLength({ min: 1, max }).withMessage(message),
        ...otherLocales.map((locale) => body(`${field}.${locale}`)
            .optional({ values: 'falsy' })
            .isString().withMessage(message)
            .bail()
            .trim()
            .isLength({ max }).withMessage(message)),
    ];
};
