import { Actor } from 'apify';
import { ScraperInput, OutputData, SELECTORS } from '../config.js';

export async function handleSearch(
    context: any,
    input: ScraperInput,
    state: { extractedCount: number }
): Promise<void> {
    const { page, request, log, enqueueLinks } = context;

    log.info(`Extracting properties from: ${request.url}`);

    if (input.maxItems && state.extractedCount >= input.maxItems) {
        log.info('Max items reached. Skipping extraction.');
        return;
    }

    try {
        await page.waitForSelector(SELECTORS.PROPERTY_CARD, { timeout: 15000 });
    } catch (e) {
        log.warning(`No properties found or timeout on ${request.url}`);
        return;
    }

    const cards = page.locator(SELECTORS.PROPERTY_CARD);
    const count = await cards.count();
    
    for (let i = 0; i < count; i++) {
        if (input.maxItems && state.extractedCount >= input.maxItems) break;

        const card = cards.nth(i);
        
        const name = await card.locator(SELECTORS.NAME).first().textContent().catch(() => '') || '';
        const urlStr = await card.locator(SELECTORS.LINK).first().getAttribute('href').catch(() => '') || '';
        const price = await card.locator(SELECTORS.PRICE).first().textContent().catch(() => '') || '';
        const rating = await card.locator(SELECTORS.RATING).first().textContent().catch(() => '') || '';
        const reviewCount = await card.locator(SELECTORS.REVIEW_COUNT).first().textContent().catch(() => '') || '';
        const location = await card.locator(SELECTORS.LOCATION).first().textContent().catch(() => '') || '';
        const roomType = await card.locator(SELECTORS.ROOM_TYPE).first().textContent().catch(() => '') || '';
        const imageUrl = await card.locator(SELECTORS.IMAGE).first().getAttribute('src').catch(() => '') || '';

        const fullUrl = urlStr ? (urlStr.startsWith('http') ? urlStr : new URL(urlStr, 'https://www.booking.com').toString()) : '';

        const data: OutputData = {
            url: fullUrl,
            name: name.trim(),
            price: price.replace(/\s+/g, ' ').trim(),
            rating: rating.trim(),
            reviewCount: reviewCount.replace(/\s+/g, ' ').trim(),
            location: location.trim(),
            roomType: roomType.trim(),
            imageUrl: imageUrl.trim(),
            scrapedAt: new Date().toISOString(),
        };

        if (data.name && data.price) {
            await Actor.pushData(data);
            await Actor.charge({ eventName: 'lead-extracted', count: 1 });
            state.extractedCount++;
            log.info(`✅ SAVED: ${data.name} (${state.extractedCount}/${input.maxItems || 'unlimited'})`);
        }
    }

    // Handle Pagination
    if (!input.maxItems || state.extractedCount < input.maxItems) {
        try {
            const nextButton = await page.$(SELECTORS.PAGINATION_NEXT);
            if (nextButton) {
                const isDisabled = await nextButton.evaluate((el: any) => el.disabled);
                if (!isDisabled) {
                    const nextUrl = await page.locator(SELECTORS.PAGINATION_NEXT).first().evaluate((node: any) => {
                        return node.tagName.toLowerCase() === 'a' ? node.href : null;
                    });
                    
                    if (nextUrl) {
                        log.info(`Enqueuing next page: ${nextUrl}`);
                        await enqueueLinks({
                            urls: [nextUrl],
                            label: 'SEARCH'
                        });
                    } else {
                        // Sometimes booking.com next button is a button, need to extract params or click
                        // Clicking can be tricky if we want to enqueue a new URL. We will just use the enqueue functionality if there's a link.
                        log.warning('Next button is not a link, might need click-based pagination (not fully supported here).');
                    }
                }
            }
        } catch (e) {
            log.warning('Could not find or process pagination.');
        }
    }
}
