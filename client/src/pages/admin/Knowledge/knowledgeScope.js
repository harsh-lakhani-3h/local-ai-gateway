export const KNOWLEDGE_ENTITY_STORAGE_KEY = 'adminKnowledgeEntityId';

/** Resolve active entity: URL ?entity_id= → sessionStorage → first entity. */
export function resolveKnowledgeEntityId(entities, searchParams) {
    if (!entities.length) return '';
    const fromUrl = searchParams.get('entity_id');
    if (fromUrl && entities.some((e) => String(e.id) === String(fromUrl))) {
        return String(fromUrl);
    }
    const stored = sessionStorage.getItem(KNOWLEDGE_ENTITY_STORAGE_KEY);
    if (stored && entities.some((e) => String(e.id) === String(stored))) {
        return String(stored);
    }
    return String(entities[0].id);
}
