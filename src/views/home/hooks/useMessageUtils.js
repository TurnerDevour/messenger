import {parseWechatEmojis} from "@/utils/tools.js";
import dayjs from "dayjs";

const createUrlRegex = () => /\b((?:(https?:\/\/)|(www\.)|)(?!\S*@\S*)(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:\/[^\s<]*)?)\b/gi;

const escapeRegExp = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getHighlightWords = (item) => {
    const hasHit = (item?.sensitiveHitList && item.sensitiveHitList.length) || (item?.prohibitedHitList && item.prohibitedHitList.length);
    const shouldHighlight = hasHit && (item?.otherContent?.sendRule !== 1 && item?.otherContent?.sendRule !== 2);

    if (!shouldHighlight) return [];

    return [...(item?.sensitiveHitList || []), ...(item?.prohibitedHitList || [])]
        .map(entry => String(entry?.word || '').trim())
        .filter(Boolean)
        .sort((a, b) => b.length - a.length);
};

const splitTextByHighlights = (text, highlightWords = []) => {
    if (!text) return [];
    if (!highlightWords.length) {
        return [{type: 'text', text, highlighted: false}];
    }

    const regex = new RegExp(highlightWords.map(word => escapeRegExp(word)).join('|'), 'gi');
    const segments = [];
    let lastIndex = 0;

    for (const match of text.matchAll(regex)) {
        const index = match.index ?? 0;

        if (index > lastIndex) {
            segments.push({type: 'text', text: text.slice(lastIndex, index), highlighted: false});
        }

        segments.push({type: 'text', text: match[0], highlighted: true});
        lastIndex = index + match[0].length;
    }

    if (lastIndex < text.length) {
        segments.push({type: 'text', text: text.slice(lastIndex), highlighted: false});
    }

    return segments;
};

const buildLinkNode = (text, highlightWords = []) => ({
    type: 'link',
    text,
    href: text.startsWith('http://') || text.startsWith('https://') ? text : `http://${text}`,
    children: splitTextByHighlights(text, highlightWords),
});

export const buildMessageRenderNodes = (raw, item = null) => {
    if (!raw) return [];

    const normalizedText = parseWechatEmojis(String(raw));
    const highlightWords = getHighlightWords(item);
    const urlRegex = createUrlRegex();
    const nodes = [];
    let lastIndex = 0;

    for (const match of normalizedText.matchAll(urlRegex)) {
        const index = match.index ?? 0;
        const rawMatch = match[0];

        if (index > lastIndex) {
            nodes.push(...splitTextByHighlights(normalizedText.slice(lastIndex, index), highlightWords));
        }

        const trimmed = rawMatch.replace(/[.,!?;:]+$/g, '');
        const trailing = rawMatch.slice(trimmed.length);

        if (trimmed) {
            nodes.push(buildLinkNode(trimmed, highlightWords));
        }

        if (trailing) {
            nodes.push(...splitTextByHighlights(trailing, highlightWords));
        }

        lastIndex = index + rawMatch.length;
    }

    if (lastIndex < normalizedText.length) {
        nodes.push(...splitTextByHighlights(normalizedText.slice(lastIndex), highlightWords));
    }

    return nodes;
};


export const formatTime = (ms) => {
    if (typeof ms !== 'number' || isNaN(ms) || ms < 0) {
        return '00:00'
    }
    return dayjs().startOf('day').add(ms, 'millisecond').format('mm:ss');
};

export const getVoiceBarStyle = (h, idx, color = '#2c2c2c') => ({
    width: '1px',
    height: `${h}px`,
    backgroundColor: color,
    animationDelay: `${idx * 0.06}s`,
    animationDuration: `${0.55 + (idx % 6) * 0.06}s`,
});

