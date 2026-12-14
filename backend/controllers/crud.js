// Reusable CRUD handlers so each resource stays tiny.
module.exports = (Model, { populate = [], searchFields = ["name"] } = {}) => ({
  list: async (req, res, next) => {
    try {
      const { search, page = 1, limit = 20, ...filters } = req.query;
      const query = { ...filters };
      if (search) {
        query.$or = searchFields.map((f) => ({ [f]: new RegExp(search, "i") }));
      }
      const skip = (Number(page) - 1) * Number(limit);
      let q = Model.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit));
      populate.forEach((p) => (q = q.populate(p)));
      const [items, total] = await Promise.all([q, Model.countDocuments(query)]);
      res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
    } catch (e) {
      next(e);
    }
  },

  get: async (req, res, next) => {
    try {
      let q = Model.findById(req.params.id);
      populate.forEach((p) => (q = q.populate(p)));
      const item = await q;
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (e) {
      next(e);
    }
  },

  create: async (req, res, next) => {
    try {
      res.status(201).json(await Model.create(req.body));
    } catch (e) {
      next(e);
    }
  },

  update: async (req, res, next) => {
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json(item);
    } catch (e) {
      next(e);
    }
  },

  remove: async (req, res, next) => {
    try {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ message: "Not found" });
      res.json({ message: "Deleted" });
    } catch (e) {
      next(e);
    }
  },
});
