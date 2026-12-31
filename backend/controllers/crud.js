// Reusable CRUD handlers so each resource stays tiny.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = (Model, { populate = [], searchFields = ["name"] } = {}) => ({
  list: async (req, res, next) => {
    try {
      const { search, page = 1, limit = 20, ...filters } = req.query;
      const query = { ...filters };
      if (search) {
        const re = new RegExp(esc(String(search)), "i");
        query.$or = searchFields.map((f) => ({ [f]: re }));
      }
      const lim = Math.min(Math.max(Number(limit) || 20, 1), 500);
      const pg = Math.max(Number(page) || 1, 1);
      let q = Model.find(query).sort({ createdAt: -1 }).skip((pg - 1) * lim).limit(lim);
      populate.forEach((p) => (q = q.populate(p)));
      const [items, total] = await Promise.all([q, Model.countDocuments(query)]);
      res.json({ items, total, page: pg, pages: Math.ceil(total / lim) });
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
