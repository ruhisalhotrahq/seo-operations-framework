# Contributing

This framework was created by Ruhi Salhotra. By contributing, you agree your contribution is released under the same licences (Apache 2.0 for code, CC BY 4.0 for written material).

1. **Keep company data out.** Use only the fictional example or new invented data on `.example` domains.
2. **Label status honestly** using the five labels in the README. "Locally tested" means a test in this repository proves it.
3. **Keep it simple.** No new dependencies in `automation/` or `artifact/` without a strong reason.
4. **Separate official guidance from our recommendations.** Link every Google claim to an official page and date it.
5. **Run the tests** before opening a pull request:
   ```bash
   node --test artifact/tests/*.test.mjs
   cd automation && npm test
   python3 artifact/tests/browser_test.py   # if you changed the interface
   ```
6. **Do not change methodology silently.** Record any change to phases, workflow steps or approvals in `CHANGELOG.md` with the reason.
