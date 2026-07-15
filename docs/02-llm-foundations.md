# LLM foundations

Models process model-specific text tokens inside a finite context window. Generation predicts likely continuations and is probabilistic unless constrained; embeddings, hashing, filtering, and citation validation can be deterministic. Prompts separate durable instructions, user questions, and delimited untrusted evidence.

Inputs and outputs consume tokens and usually have different costs. An API call serializes data, crosses a network, authenticates, waits for shared infrastructure, and deserializes a response. Latency, retries, quotas, privacy, and outages therefore belong in the architecture.
