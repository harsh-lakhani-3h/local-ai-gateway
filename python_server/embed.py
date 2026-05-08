from fastembed import TextEmbedding

model = TextEmbedding("BAAI/bge-base-en-v1.5")

def get_embedding(text):
    return list(model.embed([text]))[0].tolist()

if __name__ == "__main__":
    import sys
    text = sys.argv[1]
    print(get_embedding(text))