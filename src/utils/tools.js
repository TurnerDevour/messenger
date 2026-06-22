//格式化音频时长
import {ElMessage} from "element-plus";
import {staticFileUrl} from "@/utils/config.js";
import {wechatEmojis} from "@/utils/emojiMap.js";
import pdfIcon from '@/assets/images/pdf.png'
import docIcon from '@/assets/images/doc.png'
import xlsIcon from '@/assets/images/xls.png'
import pptIcon from '@/assets/images/ppt.png'
import htmlIcon from '@/assets/images/html.png'
import txtIcon from '@/assets/images/txt.png'
import zipIcon from '@/assets/images/zip.png'
import videoIcon from '@/assets/images/video.png'
import audioIcon from '@/assets/images/music.png'
import pictureIcon from '@/assets/images/picture.png'
import exeIcon from '@/assets/images/exe.png'
import defaultIcon from '@/assets/images/fileImage.png'
import dayjs from 'dayjs';

/**
 * 格式化音频时长
 *
 * @param duration 音频时长（毫秒）
 */
export const formatDuration = (duration) => {
    if (duration === 0) {
        return '00:00';
    }
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}


/**
 * 下载Excel文件
 *
 * @param res
 * @param fileName
 */
export const downloadExcel = (res, fileName) => {
    const blob = new Blob([res], {type: 'application/octet-stream'});
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName); // 设置下载文件名
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    ElMessage.success('导出成功');
}

/**
 * 高亮敏感词
 * @param content
 * @param item
 * @param textColor
 */
export const highlightSensitiveWord = (content, item, textColor = 'red') => {
    // 高亮显示敏感词
    if (item.sensitiveHitList) {
        for (const word of item.sensitiveHitList) {
            const regex = new RegExp(word.word, 'gi');
            content = content.replace(regex, `<span style="display: contents;color: ${textColor};">${word.word}</span>`);
        }
    }

    // 高亮显示违禁词
    if (item.prohibitedHitList) {
        for (const word of item.prohibitedHitList) {
            const regex = new RegExp(word.word, 'gi');
            content = content.replace(regex, `<span style="display: contents;color: ${textColor};">${word.word}</span>`);
        }
    }

    return content;
}

/**
 * 格式化文件大小
 *
 * 传入文件大小contentSize的单位为B，
 * 然后 contentSize / 1024得到KB，
 * contentSize / 1024 / 1024得到MB，
 * contentSize / 1024 / 1024 / 1024得到GB
 * @param {number} contentSize - 文件大小
 * */
export const formatFileSize = (contentSize) => {
    if (contentSize < 1024) {
        return contentSize + ' B';
    } else if (contentSize < 1024 * 1024) {
        return (contentSize / 1024).toFixed(2) + ' KB';
    } else if (contentSize < 1024 * 1024 * 1024) {
        return (contentSize / 1024 / 1024).toFixed(2) + ' MB';
    } else {
        return (contentSize / 1024 / 1024 / 1024).toFixed(2) + ' GB';
    }
}

/**
 * 防抖函数
 * @param {Function} func - 需要防抖的函数
 * @param {number} wait - 等待时间（毫秒）
 * @param {boolean} immediate - 是否立即执行
 */
export function debounce(func, wait, immediate = false) {
    let timeout;
    return function (...args) {
        const context = this;
        const later = () => {
            timeout = null;
            if (!immediate) func.apply(context, args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(context, args);
    };
}

/**
 * 对源语言和目标语言进行格式化。
 * @param {Object} data
 */
export function formatLanguages(data) {
    return Object.keys(data).map(key => ({
        langCode: key,
        langLabel: data[key],
    }));
}

/**
 * 获取文件名
 *
 * @param content {string} - 文件路径
 * @returns {string}
 */
export const getFileName = (content) => {
    const lasIndex = content.lastIndexOf('/');
    return content.substring(lasIndex + 1);
}

/**
 * 获取文件图标
 * @param fileName {string}
 * @return string
 */
export const getFileIcon = (fileName) => {
    const ext = fileName?.split('.').pop().toLowerCase()

    if (!ext) {
        // 如果没有扩展名，返回默认图标
        return defaultIcon; // 如果没有扩展名，返回默认图标
    }

    switch (ext) {
        case 'exe':
            return exeIcon
        case 'pdf':
            return pdfIcon
        case 'doc':
        case 'docx':
            return docIcon
        case 'xls':
        case 'xlsx':
            return xlsIcon
        case 'ppt':
        case 'pptx':
            return pptIcon
        case 'html':
        case 'htm':
            return htmlIcon
        case 'txt':
        case 'text':
            return txtIcon
        case 'mp3':
        case 'wav':
        case 'aac':
        case 'flac':
        case 'ogg':
            return audioIcon
        case 'mp4':
        case 'avi':
        case 'mov':
        case 'mkv':
        case 'wmv':
        case 'flv':
        case 'webm':
            return videoIcon
        case 'jpg':
        case 'jpeg':
        case 'png':
        case 'gif':
        case 'bmp':
        case 'svg':
            return pictureIcon
        case 'zip':
        case 'rar':
        case '7z':
        case 'tar':
        case 'gz':
        case 'bz2':
        case 'gzip':
            return zipIcon
        default:
            return defaultIcon
    }
}

/**
 *  下载文件
 * @param msgType {string} 消息类型
 * @param fileName {string} 文件名
 * @param path
 */
export const handleDownload = (msgType, fileName, path) => {
    if (msgType === 'file') {
        const a = document.createElement('a');
        a.target = '_blank';
        a.href = staticFileUrl + path;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

/**
 * 辅助函数，用于转义正则表达式中的特殊字符
 * @param string
 * @returns {*}
 */
const escapeRegExp = (string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

/**
 * 解析微信表情的函数
 * @param content
 * @returns {*}
 */
export const parseWechatEmojis = (content) => {
    // 遍历映射表中的每一个表情
    for (const emoji in wechatEmojis) {
        // 使用正则表达式替换文本中的微信表情格式为相应的表情图片URL或者Unicode字符
        const regex = new RegExp(escapeRegExp(emoji), 'g');
        content = content.replace(regex, wechatEmojis[emoji]);
    }
    return content;
}

/**
 * 判断给定时间是否在24小时内
 * @param {string|number|Date} time - 要判断的时间，可为时间字符串、时间戳或Date对象
 * @returns {boolean} - 在24小时内返回true，否则返回false
 */
export const isWithin24Hours = (time) => {
    return dayjs(time).isAfter(dayjs().subtract(24, 'hour'));
};

/**
 * 获取下划线后的文本
 * @param text
 * @returns {*}
 */
export const getTextAfterUnderscore = (text) => {
    const lastSlashIndex = text.lastIndexOf('/');
    const substringAfterSlash = text.substring(lastSlashIndex + 1);
    const firstUnderscoreIndex = substringAfterSlash.indexOf('_');
    if (firstUnderscoreIndex !== -1) {
        return substringAfterSlash.substring(firstUnderscoreIndex + 1);
    } else {
        return substringAfterSlash;
    }
}

/**
 * 获取中划线前面的文本
 * @param text
 * @return {*}
 */
export function getTextBeforeHyphen(text) {
    if (!text) return
    const lastSlashIndex = text.lastIndexOf('-');
    if (lastSlashIndex !== -1) {
        return text.substring(0, lastSlashIndex);
    }
}

/**
 * 去除 null、''、[]、{} undefined等空值
 * @param obj
 * @returns {Object}
 *
 */
export const removeEmptyValues = (obj = {}) => {
    if (typeof obj !== 'object' || obj === null) {
        return {};
    }
    return Object.fromEntries(
        Object.entries(obj)
            .filter(([_, value]) => {
                if (Array.isArray(value)) {
                    return value.length > 0;
                }
                if (typeof value === 'object') {
                    return value && Object.keys(value).length > 0;
                }
                return value !== null && value !== undefined && value !== '';
            })
    );
};

/**
 * 判断文本中是否包含代码片段
 * @param item
 * @returns {boolean}
 */
export function containsCode(item) {
    if (!item.content) return false;
    // 常见代码特征：缩进、分号、花括号、关键字等
    const codePatterns = [
        /^\s{2,}/m, // 行首缩进
        /[{};]/,    // 花括号或分号
        /\b(function|var|let|const|if|else|for|while|return|class|import|export|def|public|private|void|int|float|String)\b/,
        /<\w+.*?>.*?<\/\w+>/, // HTML标签
        /\/\/|#|\/\*/, // 注释
    ];
    return codePatterns.some(reg => reg.test(item.content));
}

// 限制内容中出现#、$、%和表情符号
export function specialContext(content) {
    return content.replace(/[#%$]/g, '').replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '')

}

// 计算比率并格式化为百分比字符串
export const formatRate = (numerator, denominator) => {
    const currentNumerator = Number(numerator)
    const currentDenominator = Number(denominator)

    if (!Number.isFinite(currentNumerator) || !Number.isFinite(currentDenominator) || currentDenominator <= 0) {
        return '-'
    }

    return `${((currentNumerator / currentDenominator) * 100).toFixed(2)}%`
}
