import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { subscribeSharedDocument } from './dataCache';
import { HOME_LINKS_COLLECTION, HOME_LINKS_DOC_ID, normalizeHomeLinks } from '../utils/homeLinks';

/** Recebe categorias e links da Home sempre válidos (vazio se o documento ainda não existe). */
export const subscribeHomeLinks = (callback) =>
    subscribeSharedDocument(HOME_LINKS_COLLECTION, HOME_LINKS_DOC_ID, (docData) => {
        callback(normalizeHomeLinks(docData));
    });

/** Grava a lista inteira (categorias e links) já normalizada. */
export const saveHomeLinks = async (data) => {
    const clean = normalizeHomeLinks(data);
    await setDoc(doc(db, HOME_LINKS_COLLECTION, HOME_LINKS_DOC_ID), {
        ...clean,
        updatedAt: new Date().toISOString()
    });
    return clean;
};
