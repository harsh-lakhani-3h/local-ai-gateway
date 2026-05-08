import chromadb
import uuid
import os

CHROMA_PATH = os.getenv("CHROMA_PATH", "./chroma_db")

# ------------------------------
# Initialize or get Chroma collection
# ------------------------------
def get_collection():
    """
    Returns a persistent Chroma collection called 'knowledge'.
    """
    client = chromadb.PersistentClient(path=CHROMA_PATH)
    return client.get_or_create_collection(name="knowledge")

def delete_document(doc_id: str):
    """
    Deletes all chunks of a specific document from Chroma using its doc_id.
    """
    collection = get_collection()
    
    # Delete all chunks where metadata doc_id matches
    collection.delete(where={"doc_id": str(doc_id)})
    print(f"Deleted document {doc_id} from Chroma.")

# ------------------------------
# Add documents to the collection
# ------------------------------
def add_documents(entity_id, doc_id, chunks, embeddings):
    """
    Add chunks of documents with embeddings to Chroma.

    Args:
        entity_id (str|int): Identifier for the entity.
        doc_id (str|int): Identifier for the document.
        chunks (list[str]): List of document chunks.
        embeddings (list[list[float]]): List of embeddings corresponding to chunks.
    """
    collection = get_collection()

    if not chunks:
        raise ValueError("No chunks provided")

    if len(chunks) != len(embeddings):
        raise ValueError("Number of chunks and embeddings must match")

    # Ensure embeddings are floats
    embeddings = [[float(x) for x in emb] for emb in embeddings]

    # Generate unique IDs for each chunk
    ids = [f"{doc_id}_{i}_{uuid.uuid4().hex[:6]}" for i in range(len(chunks))]

    # Metadata for each chunk
    metadatas = [
        {"entity_id": str(entity_id), "doc_id": str(doc_id)}
        for _ in chunks
    ]

    print(f"Adding {len(chunks)} chunks to Chroma...")
    collection.add(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadatas
    )


# ------------------------------
# Query documents from the collection
# ------------------------------
def query_rag(query_embedding, entity_id, top_k=5):
    """
    Retrieve top-k documents for a given query embedding and entity_id.

    Args:
        query_embedding (list[float]): Embedding vector for the query.
        entity_id (str|int): Entity to filter the search.
        top_k (int): Number of results to return.

    Returns:
        list[str]: List of retrieved document chunks.
    """
    collection = get_collection()

    # Ensure embedding is a list of floats
    query_embedding = [float(x) for x in query_embedding]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where={"entity_id": str(entity_id)}
    )

    # Return just the documents
    return results.get("documents", [[]])[0]  # results['documents'] is a list of lists