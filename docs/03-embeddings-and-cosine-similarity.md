# Embeddings and cosine similarity

An embedding is a lossy numeric representation in a model-specific vector space. Nearby meanings are a useful mental model, not a guarantee. Different models create incompatible coordinates.

For vectors a and b, dot product is Σaᵢbᵢ, magnitude is √Σaᵢ², and cosine is (a·b)/(|a||b|). [1,0] versus [1,0] gives 1; [1,0] versus [0,1] gives 0. In 3D, [1,1,0]·[2,0,0]=2; magnitudes √2 and 2 yield 1/√2≈0.707. Positive scaling changes magnitude, not direction.

Normalized vectors have magnitude one. Zero vectors are invalid. Similarity is ranking—not truth, correctness, usefulness, or calibrated probability. Thresholds depend on model, chunks, corpus, and queries and require evaluation. Deterministic mock vectors are repeatable but remain unsuitable for synonym-rich domains.
