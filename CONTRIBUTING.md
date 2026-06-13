# Contributing

This project is built for a hackathon, so changes should stay focused and easy to
review.

## Development Rules

- Keep frontend, agent, contracts, tests, and docs separated by directory.
- Prefer explicit typed interfaces over loose dictionaries.
- Keep agent output structured as JSON so it can be rendered, tested, and written on-chain.
- Do not add real private keys, RPC credentials, or API keys to the repository.
- New core behavior should include a scenario fixture or a unit test.

## Code Style

- Python follows Google-style docstrings and type annotations.
- TypeScript should keep UI data and rendering components clearly separated.
- Solidity should avoid external dependencies unless the dependency is necessary.

## Pull Request Checklist

- `ruff check src/agent tests`
- `pytest`
- `npm run compile:contracts`
- README or docs updated when behavior changes
