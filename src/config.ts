export interface ScraperInput {
    startUrls: Array<{ url: string }>;
    maxItems?: number;
    proxyConfiguration?: {
        useApifyProxy?: boolean;
        apifyProxyGroups?: string[];
        apifyProxyCountry?: string;
    };
}

export interface OutputData {
    url: string;
    name: string;
    price: string;
    rating: string;
    reviewCount: string;
    location: string;
    roomType: string;
    imageUrl: string;
    scrapedAt: string;
}

export const SELECTORS = {
    PROPERTY_CARD: '[data-testid="property-card"]',
    NAME: '[data-testid="title"]',
    LINK: '[data-testid="title-link"]',
    PRICE: '[data-testid="price-and-discounted-price"]',
    RATING: '[data-testid="review-score"] > div:first-child',
    REVIEW_COUNT: '[data-testid="review-score"] > div:nth-child(2)',
    LOCATION: '[data-testid="address"]',
    ROOM_TYPE: '[data-testid="recommended-units"] [role="link"] > span, [data-testid="recommended-units"] h4',
    IMAGE: '[data-testid="image"]',
    PAGINATION_NEXT: 'button[aria-label="Next page"], [data-testid="pagination-next"]'
};

export const CONFIG = {
    MAX_RETRIES: 3,
    REQUEST_TIMEOUT: 60000,
    MAX_CONCURRENCY: 3,
};
