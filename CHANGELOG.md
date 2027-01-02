# Changelog

## [4.1.0](https://github.com/osloer-industries/markdown-link-check/compare/v4.0.0...v4.1.0) (2027-01-02)


### Features

* add basic ignore subpaths argument ([cedaaeb](https://github.com/osloer-industries/markdown-link-check/commit/cedaaebdedaaa5f8f9c2e7d598c1d44cbba30906))
* add basic ignore subpaths argument ([4bf03da](https://github.com/osloer-industries/markdown-link-check/commit/4bf03dacc0c0fb983d29ee16c11c1986c0561b56))
* Add CLI arg for projectBaseUrl ([311a0fa](https://github.com/osloer-industries/markdown-link-check/commit/311a0fa751398bb2de8f6b51fba3c8b3294bd066))
* add global option to replacementPatterns ([2a85427](https://github.com/osloer-industries/markdown-link-check/commit/2a854275f28ae11e3d47cd874f8569104a000c0e))
* add global option to replacementPatterns ([976aa90](https://github.com/osloer-industries/markdown-link-check/commit/976aa90c6513df9866282d87153139830498273e))
* add repository-relative Markdown link checking (ESM API) ([1ac51ef](https://github.com/osloer-industries/markdown-link-check/commit/1ac51ef5617abb850a18ec6d5ea17b7452da97b4))
* add support for unicode characters in anchor links ([f0c6b7b](https://github.com/osloer-industries/markdown-link-check/commit/f0c6b7bfc5ddaeb53925af5bc8777ab1d2f35033))
* add support for unicode characters in anchor links ([b54367e](https://github.com/osloer-industries/markdown-link-check/commit/b54367e82dd6f6a564fdcab8675a5e84bee4eecb))
* add support for unicode characters in anchor links ([b2beaa0](https://github.com/osloer-industries/markdown-link-check/commit/b2beaa0e48116e10cbe42037b1544c786ce57a9e))
* anchor link checks support HTML tags like `<a name="foo"></a>` ([0348390](https://github.com/osloer-industries/markdown-link-check/commit/0348390f2088f301161b92c731fe7d68b3f5d570))
* anchor link checks support HTML tags like `<a name="foo"></a>` ([cb1cb61](https://github.com/osloer-industries/markdown-link-check/commit/cb1cb610ac08ba78d9f8735402929722d7253088))
* implement JUnit reporter ([#486](https://github.com/osloer-industries/markdown-link-check/issues/486)) ([c54543a](https://github.com/osloer-industries/markdown-link-check/commit/c54543a721b7ee929fd727145cd7f3a03d8de5c2))
* support iterate link check over directories in CLI ([8e402b1](https://github.com/osloer-industries/markdown-link-check/commit/8e402b17bc3a89533d44a34377472b01d1cf64ab))
* **tooling:** align phase 0/1 quality gate with org template ([#12](https://github.com/osloer-industries/markdown-link-check/issues/12)) ([4bce8c7](https://github.com/osloer-industries/markdown-link-check/commit/4bce8c7210fe248cf72699c86edc272cf3434a74))


### Bug Fixes

* add used `@eslint/js` to dev dependencies in package.json ([685bb56](https://github.com/osloer-industries/markdown-link-check/commit/685bb56603e748017afcd83cbd712b3ec65a0355))
* add used `@eslint/js` to dev dependencies in package.json ([4493452](https://github.com/osloer-industries/markdown-link-check/commit/449345270bbfb1cfa48952e371ac0eb62c766cde))
* add used `@eslint/js` to dev dependencies in package.json ([b0a27f0](https://github.com/osloer-industries/markdown-link-check/commit/b0a27f0e56162be3b50ebfd0ea72e678e0efede8))
* clear Sonar issues and reduce duplicated test setup ([#7](https://github.com/osloer-industries/markdown-link-check/issues/7)) ([d0673d2](https://github.com/osloer-industries/markdown-link-check/commit/d0673d274553c6ddda9618a2d91d662a45e4c06a))
* clear SonarCloud security findings (ReDoS, Docker, release workflow) ([#4](https://github.com/osloer-industries/markdown-link-check/issues/4)) ([05e65c2](https://github.com/osloer-industries/markdown-link-check/commit/05e65c25ccc74bda0a87fe8487403e7b55efe3ec))
* **deps:** clear npm audit via bumps and patched overrides ([#2](https://github.com/osloer-industries/markdown-link-check/issues/2)) ([163d87d](https://github.com/osloer-industries/markdown-link-check/commit/163d87de37d11a75cd2bfda45b173a082eb3c2f2))
* **deps:** override js-yaml for GHSA-2xrw-5p2q-h55j ([#22](https://github.com/osloer-industries/markdown-link-check/issues/22)) ([072c339](https://github.com/osloer-industries/markdown-link-check/commit/072c3391cfa2b9e353b3b3e52a5610886eae4b55))
* **deps:** resolve minimatch GHSA-3924-r96c-gp9w at 11.0.10 ([#15](https://github.com/osloer-industries/markdown-link-check/issues/15)) ([dcf6c4b](https://github.com/osloer-industries/markdown-link-check/commit/dcf6c4bd16c50ad98091c18b5ca6b0c64e8fd61d))
* ensure correct pluralization of output messages ([8346bf9](https://github.com/osloer-industries/markdown-link-check/commit/8346bf95420a1db8d97eab0bba8c6af3928389f6))
* Error: Callback was already called ([2b11cd7](https://github.com/osloer-industries/markdown-link-check/commit/2b11cd7481e5fc7550e6c098a948a6ab8cf85ef8))
* fix crash [#297](https://github.com/osloer-industries/markdown-link-check/issues/297) ([6a832ab](https://github.com/osloer-industries/markdown-link-check/commit/6a832ab98407905d8c28f15886c17069b15a4d8c))
* fix crash [#297](https://github.com/osloer-industries/markdown-link-check/issues/297) ([641b837](https://github.com/osloer-industries/markdown-link-check/commit/641b837e7d4daf7810e4fdcbed84c8b020852e22))
* **linter:** esversion -&gt; 11 ([f7b81fd](https://github.com/osloer-industries/markdown-link-check/commit/f7b81fd7918559208f5c4a4f923b60185421a944))
* make --quiet flag only output errors ([dda2072](https://github.com/osloer-industries/markdown-link-check/commit/dda207252fae2beb6c0ebcb41f1c3dc8c9da1190))
* make --quiet flag only output errors ([648b662](https://github.com/osloer-industries/markdown-link-check/commit/648b66265592b43823073845f3aea6e6bb0ccce2))
* **markdown-link-check:** commander breakage ([7d83c78](https://github.com/osloer-industries/markdown-link-check/commit/7d83c78cbfb1be12632c433561ae63ac69b873dc)), closes [#323](https://github.com/osloer-industries/markdown-link-check/issues/323)
* **markdown-link-check:** reporters module not found error ([c6bd140](https://github.com/osloer-industries/markdown-link-check/commit/c6bd140b15fbdeaa7864d02f7f5eff4e4c8a771f)), closes [#368](https://github.com/osloer-industries/markdown-link-check/issues/368)
* missing dependency ([63f374f](https://github.com/osloer-industries/markdown-link-check/commit/63f374f7b210f197541fb03490d90d12556efd17))
* move script back to its original location Fixes [#370](https://github.com/osloer-industries/markdown-link-check/issues/370) ([22af5b6](https://github.com/osloer-industries/markdown-link-check/commit/22af5b63dea2f29fd0c8a020b2596bb620bcfe8c))
* Node 24 consumer installs and repo CLI symlinks ([#20](https://github.com/osloer-industries/markdown-link-check/issues/20)) ([d3ba408](https://github.com/osloer-industries/markdown-link-check/commit/d3ba4080081c7f456dfc587af6b4709dee37bc05))
* normalize CLI entry paths for Windows (pathToFileURL) ([3ee5427](https://github.com/osloer-industries/markdown-link-check/commit/3ee5427783621b911ce9254edb688c2292664963))
* remove not used `const url` ([5e4419a](https://github.com/osloer-industries/markdown-link-check/commit/5e4419a176c27b891edc5f4f67fa642f0e888c10))
* remove not used `const url` ([d9af718](https://github.com/osloer-industries/markdown-link-check/commit/d9af7188fc4fc2600d34433ee818e00f94a2a937))
* remove not used `const url` ([106495e](https://github.com/osloer-industries/markdown-link-check/commit/106495e72f1d41c2969a5bd3f0b51f97abab8433))
* **reporters:** don't register on exit handler unless reporter is selected ([e7c73af](https://github.com/osloer-industries/markdown-link-check/commit/e7c73af0e7011c5d7eb82ad68bc273f8e53d1038))
* **reporters:** MODULE_NOT_FOUND when working directory not script directory ([c801280](https://github.com/osloer-industries/markdown-link-check/commit/c8012805215bffd86fce53caa8ac06fa1d0a414c)), closes [#368](https://github.com/osloer-industries/markdown-link-check/issues/368)
* return exit code 1 when dead links found ([2913ff1](https://github.com/osloer-industries/markdown-link-check/commit/2913ff1651aee8194eb0af9fb5a1b42563f19144))
* return exit code 1 when dead links found ([bc78f05](https://github.com/osloer-industries/markdown-link-check/commit/bc78f0566f08be92c66d95238557e865e4cfc114))

## Changes

## Version 3.15.0

* Improve code block removal by @vismam 
* update dependencies

## Version 3.14.2

* test: update content string by @uberjew666 in https://github.com/tcort/markdown-link-check/pull/521
* chore(deps): bump xmlbuilder2 from 3.1.1 to 4.0.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/525
* chore(deps-dev): bump eslint from 9.37.0 to 9.38.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/524
* chore(deps): bump actions/setup-node from 5 to 6 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/527
* chore(deps-dev): bump @eslint/js from 9.37.0 to 9.38.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/526
* chore(deps): bump commander from 14.0.1 to 14.0.2 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/528
* chore(deps-dev): bump globals from 16.4.0 to 16.5.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/532
* chore(deps-dev): bump eslint from 9.38.0 to 9.39.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/530
* ci: add Node.js 25 to test workflow by @MikeMcC399 in https://github.com/tcort/markdown-link-check/pull/533
* chore(deps-dev): bump mocha from 11.7.4 to 11.7.5 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/537
* chore(deps-dev): bump @eslint/js from 9.39.0 to 9.39.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/536
* chore(deps-dev): bump eslint from 9.39.0 to 9.39.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/535
* Fix: Error: Callback was already called by @cristiklein in https://github.com/tcort/markdown-link-check/pull/540
* chore(deps-dev): bump glob from 10.4.5 to 10.5.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/542
* chore(deps): bump js-yaml from 4.1.0 to 4.1.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/541

## Version 3.14.1

* fix: return exit code 1 when dead links found by @kt3k in https://github.com/tcort/markdown-link-check/pull/452

## Version 3.14.0

* docs: added a link to the badge by @Lubov66 in https://github.com/tcort/markdown-link-check/pull/428
* docs: added shield and license link by @Lubov66 in https://github.com/tcort/markdown-link-check/pull/429
* docs: added a badge to the stars and forks by @Lubov66 in https://github.com/tcort/markdown-link-check/pull/430
* chore(deps-dev): bump eslint from 9.22.0 to 9.23.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/432
* docs: added a new badge to the releases by @Lubov66 in https://github.com/tcort/markdown-link-check/pull/431
* docs: migrate Docker instructions to relative bind mount by @MikeMcC399 in https://github.com/tcort/markdown-link-check/pull/420
* test(integration): Add simple integration test by @WillGibson in https://github.com/tcort/markdown-link-check/pull/416
* docs: Update usage in README.md with output from --help by @WillGibson in https://github.com/tcort/markdown-link-check/pull/417
* chore(admin): Add CODEOWNERS file by @WillGibson in https://github.com/tcort/markdown-link-check/pull/421
* chore(admin): Automate admin for stale issues and pull requests by @WillGibson in https://github.com/tcort/markdown-link-check/pull/422
* chore(deps-dev): bump eslint from 9.23.0 to 9.24.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/437
* chore(deps-dev): bump express from 4.21.2 to 5.1.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/436
* docs: README rebrand npm package zeit/ms to ms by @MikeMcC399 in https://github.com/tcort/markdown-link-check/pull/434
* chore(deps): Remove unused dependencies by @WillGibson in https://github.com/tcort/markdown-link-check/pull/415
* chore(deps-dev): bump eslint from 9.21.0 to 9.24.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/441
* chore(deps-dev): bump @eslint/js from 9.24.0 to 9.25.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/444
* chore(deps-dev): bump eslint from 9.24.0 to 9.25.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/443
* chore(deps-dev): bump @eslint/js from 9.25.0 to 9.25.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/447
* chore(deps-dev): bump eslint from 9.25.0 to 9.25.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/446
* docs: remove reference to isemail - no longer used by @MikeMcC399 in https://github.com/tcort/markdown-link-check/pull/442
* chore(deps-dev): bump @eslint/js from 9.25.1 to 9.26.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/450
* chore(deps-dev): bump mocha from 11.1.0 to 11.2.2 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/451
* chore(deps-dev): bump eslint from 9.25.1 to 9.26.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/449
* chore(deps-dev): bump globals from 16.0.0 to 16.1.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/453
* docs: update link to maintained github action by @gjermundgaraba in https://github.com/tcort/markdown-link-check/pull/454
* chore(deps): bump undici from 6.21.1 to 6.21.3 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/455
* chore(deps-dev): bump eslint from 9.26.0 to 9.27.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/461
* chore(deps): bump commander from 13.1.0 to 14.0.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/460
* chore(deps-dev): bump mocha from 11.2.2 to 11.3.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/459
* chore(deps-dev): bump @eslint/js from 9.26.0 to 9.27.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/458
* chore(deps-dev): bump globals from 16.1.0 to 16.2.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/465
* chore(deps-dev): bump mocha from 11.3.0 to 11.5.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/464
* chore(deps-dev): bump @eslint/js from 9.27.0 to 9.28.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/466
* chore(deps-dev): bump eslint from 9.27.0 to 9.28.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/467
* chore(admin): Add issue forms by @WillGibson in https://github.com/tcort/markdown-link-check/pull/423
* chore(deps-dev): bump mocha from 11.5.0 to 11.6.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/468
* chore(deps-dev): bump @eslint/js from 9.28.0 to 9.29.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/471
* chore(deps-dev): bump eslint from 9.28.0 to 9.29.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/472
* chore(deps-dev): bump mocha from 11.6.0 to 11.7.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/474
* chore(deps-dev): bump mocha from 11.7.0 to 11.7.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/477
* chore(deps-dev): bump eslint from 9.29.0 to 9.30.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/476
* chore(deps-dev): bump eslint from 9.30.0 to 9.30.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/479
* chore(deps-dev): bump globals from 16.2.0 to 16.3.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/480
* chore(deps-dev): bump @eslint/js from 9.30.0 to 9.30.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/481
* chore(deps-dev): bump @eslint/js from 9.30.1 to 9.31.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/482
* ci: increase number of days before automatic closing by @smainil in https://github.com/tcort/markdown-link-check/pull/484
* chore(deps): bump chalk from 5.4.1 to 5.5.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/489
* chore(deps-dev): bump eslint from 9.30.1 to 9.32.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/487
* chore(deps-dev): bump @eslint/js from 9.31.0 to 9.32.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/488
* chore(deps): bump actions/checkout from 4 to 5 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/494
* chore(deps-dev): bump @eslint/js from 9.32.0 to 9.33.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/493
* chore(deps-dev): bump eslint from 9.32.0 to 9.33.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/492
* chore(deps): bump chalk from 5.5.0 to 5.6.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/496
* chore(deps-dev): bump eslint from 9.33.0 to 9.34.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/498
* chore(deps-dev): bump @eslint/js from 9.33.0 to 9.34.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/499
* Implement JUnit reporter by @Gijsreyn in https://github.com/tcort/markdown-link-check/pull/486
* chore(deps-dev): bump mocha from 11.7.1 to 11.7.2 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/505
* chore(deps): bump actions/stale from 9 to 10 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/506
* chore(deps): bump actions/setup-node from 4 to 5 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/503
* chore(deps-dev): bump @eslint/js from 9.34.0 to 9.35.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/502
* chore(deps-dev): bump eslint from 9.34.0 to 9.35.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/504
* Remove @WillGibson from CODEOWNERS by @WillGibson in https://github.com/tcort/markdown-link-check/pull/507
* fix: ensure correct pluralization of output messages by @G-Rath in https://github.com/tcort/markdown-link-check/pull/500
* chore(deps): bump commander from 14.0.0 to 14.0.1 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/508
* chore(deps): bump chalk from 5.6.0 to 5.6.2 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/510
* chore(deps-dev): bump globals from 16.3.0 to 16.4.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/509
* chore(deps): bump link-check from 5.4.0 to 5.5.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/515
* chore(deps-dev): bump eslint from 9.35.0 to 9.36.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/514
* chore(deps-dev): bump @eslint/js from 9.35.0 to 9.36.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/513
* ci: remove Node.js 18 and 23, add 24 to test workflow by @MikeMcC399 in https://github.com/tcort/markdown-link-check/pull/512
* Bump `link-check` to fix multiple email link handing by @DanielYang59 in https://github.com/tcort/markdown-link-check/pull/511
* chore(deps-dev): bump @eslint/js from 9.36.0 to 9.37.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/518
* chore(deps-dev): bump mocha from 11.7.2 to 11.7.4 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/516
* chore(deps-dev): bump eslint from 9.36.0 to 9.37.0 by @dependabot[bot] in https://github.com/tcort/markdown-link-check/pull/517

## Version 3.13.7

* Do not override reporter option if not defined in config file (issue #369) by @smainil in https://github.com/tcort/markdown-link-check/pull/372
* chore(deps-dev): bump eslint from 9.14.0 to 9.20.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/408
* chore(deps-dev): bump @eslint/js from 9.14.0 to 9.20.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/407
* chore(deps-dev): bump express from 4.21.1 to 4.21.2 by @dependabot in https://github.com/tcort/markdown-link-check/pull/383
* chore(deps): bump proxy-agent from 6.4.0 to 6.5.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/384
* chore(deps): bump chalk from 5.3.0 to 5.4.1 by @dependabot in https://github.com/tcort/markdown-link-check/pull/392
* chore(deps-dev): bump globals from 15.12.0 to 15.14.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/391
* chore(deps-dev): bump @eslint/js from 9.20.0 to 9.21.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/414
* chore(deps-dev): bump mocha from 10.8.2 to 11.1.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/399
* chore(deps): bump commander from 12.1.0 to 13.1.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/400
* chore(deps-dev): bump eslint from 9.20.0 to 9.21.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/419
* chore(deps-dev): bump globals from 15.14.0 to 16.0.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/418
* chore(deps-dev): bump @eslint/js from 9.21.0 to 9.22.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/426
* chore(deps-dev): bump eslint from 9.21.0 to 9.22.0 by @dependabot in https://github.com/tcort/markdown-link-check/pull/425

## Version 3.13.6

- fix: move script back to its original location

## Version 3.13.5

- fix: MODULE_NOT_FOUND error #368

## Version 3.13.4

- fix: MODULE_NOT_FOUND error #368

## Version 3.13.3

- fix: MODULE_NOT_FOUND error #368

## Version 3.13.2

- fix: MODULE_NOT_FOUND error #368

## Version 3.13.1

- fix: MODULE_NOT_FOUND error #368

## Version 3.13.0

- feat: anchor link checks support HTML tags like `<a name="foo"></a>` #331 @dklimpel
- ✨ add support for additional test reporters #364 @dudeofawesome
- feat: support iterate link check over directories in CLI #334 @dklimpel
- Update hook names #366 @henrygerardmoore
- chore(deps): remove lodash #332 @dklimpel
- fix: add used `@eslint/js` to dev dependencies in package.json #330 @dklimpel
- fix: remove not used const url #329 @dklimpel
- feat: add support for unicode characters in anchor links #328 @dklimpel
- docs(readme): explain named regex groups in replacementPatterns #327 @AndreyNautilus
- ci: bump nodejs #367 @dklimpel
- update dependencies

## Version 3.12.2

- fix status badge in README by @dklimpel in https://github.com/tcort/markdown-link-check/pull/303
- enable skipped tests for hash links by @dklimpel in https://github.com/tcort/markdown-link-check/pull/306
- chore: Upgrade to ESLint 9 by @nschonni in https://github.com/tcort/markdown-link-check/pull/318
- Check GitHub markdown section links by @rkitover in https://github.com/tcort/markdown-link-check/pull/312
- docs: add example for GitLab pipeline by @dklimpel in https://github.com/tcort/markdown-link-check/pull/309
- ci: Use matrix for cross-OS testing by @nschonni in https://github.com/tcort/markdown-link-check/pull/307

## Version 3.12.1

- fix: fix crash #297 @CanadaHonk
- Set `ipv4first` for tests in CI @dklimpel
- Bump node for release @dklimpel

## Version 3.12.0

- feat: add basic ignore subpaths argument @CanadaHonk
- feat: add global option to replacementPatterns @CanadaHonk
- refactor: replace url.parse with new URL @CanadaHonk
- docs: update readme to be clearer for projectBaseUrl opt @nwcm
- feat: Add support to load md files via proxy @dklimpel
- chore: upgrade dependencies

## Version 3.11.2

* chore(deps-dev): bump eslint from 8.38.0 to 8.39.0 (@dependabot)
* fixed the error when there is no --config option (@mkusaka)
* chore(deps): bump commander from 10.0.0 to 10.0.1 (@dependabot)
* Updated elgohr/Publish-Docker-Github-Action to a supported version (v5) (@elgohr)
* chore: upgrade dependencies (@tcort)

## Version 3.11.1

* fix:Config-file-and-others-options-ignored (@kevinvalleau)
* chore(deps-dev): bump eslint from 8.35.0 to 8.38.0 (@dependabot)

## Version 3.11.0

* tests: add test for link to a header with special character #227 (@kayman-mk)
* fix: make --quiet flag only output errors #230 (@tcrasset)
* feat: Add CLI arg for projectBaseUrl #232 (@pvallone)
* chore: Add Dependabot for version updates #234 (@nschonni)
* ci: Add current Node versions to matrix build #235 (@nschonni)
* ci: Remove disabled Docker workflow #242 (@nschonni)
* chore: Convert JSHint to ESLint #243 (@nschonni)
* ci: Use array for release type schema #244 (@nschonni)
* docs: Add how to run as pre-commit to README #245 (@vorburger)
* chore: upgrade dependencies (@tcort)
* fix: broken link in `README.md` (@tcort)

## Version 3.10.3

* upgrade dependencies

## Version 3.10.2

* fix missing dependency

## Version 3.10.1

* upgrade dependencies
* fix anchor regressions (@reyang)
* fix ci build (@chenrui333 @ nschonni)

## Version 3.10.0

* #91 check anchor links.

## Version 3.9.3

* #184 fix issue with config loading.  (@kenji-miyake)

## Version 3.9.2

* #182 fix issue with markdown-link-check utility.  set baseUrl for each file. (@kenji-miyake)

## Version 3.9.1

* #78/#179 support multi inputs (@kenji-miyake)
* #181 Update marked and markdown-link-extractor dependencies. (@tcort)

## Version 3.9.0

* #149 add -V, --version command line flags (@tcort)
* #164 indent console output (@brandones)
* #170 pre-commit support (@janosh)
* #173 update docs (@karl-johan-grahn)
* #174 Symlink executable into PATH (@carlsmedstad)
* #177 upgrade command line tool from request to needle (@tcort)

## Version 3.8.8

* Update docs with respect to recursive scan

## Version 3.8.7

* update dependencies #161

## Version 3.8.6

* support env vars in http headers (#146)
* add `{{BASEURL}}` as replacement pattern (#145)

## Version 3.8.5

* #142 update link-check dependency

## Version 3.8.4

* #106 / #114 / #126 better 429 handling
* #129 / #135 add timeout option
* #122 fix typo
* #139 add other tools and linters
* #121 / #132 github actions
* #110 / #127 / #113 / #133 / #140 docker images 
* update dependencies

## Version 3.8.3

* update dependencies (Fixes #86)

## Version 3.8.2

* update dependencies

## Version 3.8.1

* update dependencies
* Remove unnecessary files in the package published to npmjs #92

## Version 3.8.0

* update dependencies #81
* Surface dead links in results output #82
* Add support for disable comments #83
* Suggest `--save-dev` rather than `--save` in `README.md` #63

## Version 3.7.3

* update dependencies #74

## Version 3.7.2

* Fix fs access anti pattern #62

## Version 3.7.1

* Fix accessing fs.constants.F_OK #58

## Version 3.7.0

* Add verbose mode for showing detailed error information #55
* Fix issue with fs constants #53
* Fix invalid argument errors #54

## Version 3.6.2

* fix crash when 1st link is ignored/replaced

## Version 3.6.1

* ignore query string in links to local files

## Version 3.6.0

* replacement patterns

## Version 3.5.5

* better handling of malformed URLs and unsupported protocols.
* support RFC6068 style hfields in mailto: links.

## Version 3.5.4

* update markdown-link-extractor dependency to support image links with image size attributes

## Version 3.5.3

* docker run fixes

## Version 3.5.2

* support for parentheses in URLs

## Version 3.5.1

* don't show 'No hyperlinks found!' when quiet

## Version 3.5.0

* introduce `--quiet` mode that displays errors (dead links) only
* support for ignore patterns to skip the link check for certain links

## Version 3.4.0

* support for providing custom HTTP headers

## Version 3.3.1

* update dependencies to avoid CVE-2018-3728
