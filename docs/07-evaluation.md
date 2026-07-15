# Evaluation

npm run eval reports hit rate at K, precision at K, recall at K, reciprocal rank, abstention accuracy, citation validity, fragment match, and latency. Cases without relevant documents do not distort relevance averages.

Data must resemble real usage. One average can hide catastrophic failure types. Calibrate thresholds against tradeoffs and inspect cases. Deterministic ground truth is preferable when available; LLM-as-judge remains a heuristic with bias, variance, and cost.
