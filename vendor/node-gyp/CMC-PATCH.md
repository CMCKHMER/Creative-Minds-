# Temporary node-gyp tar 8 compatibility patch

Vendored from the npm `node-gyp@13.1.0` package (MIT; see LICENSE). The
package manifest changes the tar dependency to 8.1.3 or newer and removes
upstream development-only dependencies and scripts, which otherwise npm
installs for a linked local package. `lib/install.js` passes the download
stream to tar 8 via its `input` option instead of treating the extractor as
an old-style Node stream. This follows the compatibility approach proposed
in https://github.com/nodejs/node-gyp/pull/3396, which was not merged when
this patch was added.

The root override is relative to the hoisted `node_modules/re2` package,
which requests node-gyp as an optional transitive dependency. The lockfile
must resolve it to `vendor/node-gyp`; verify this and clean installs when
changing npm, re2, or the dependency tree. Remove this vendored copy and
its override when an officially released compatible node-gyp is available.
