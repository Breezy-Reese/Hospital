// Removes MongoDB operator keys ("$ne", "$gt"...) and dotted keys from request input,
// so a request body or query string can't smuggle in a database query.
function clean(o) {
  if (Array.isArray(o)) return o.forEach(clean);
  if (o && typeof o === "object") {
    for (const k of Object.keys(o)) {
      if (k.startsWith("$") || k.includes(".")) delete o[k];
      else clean(o[k]);
    }
  }
}

module.exports = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
