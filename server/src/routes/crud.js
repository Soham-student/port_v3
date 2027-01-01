import { Router } from 'express';
import * as seedData from '../../../src/data/seedData.js';
import { isId } from '../models/index.js';

const samples = {
  projects: seedData.projects,
  experience: seedData.experience,
  skill_groups: seedData.skills,
};

function checkId(req, res, next) {
  if (!isId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  next();
}

/** Public, read-only list router with fallback to seedData if DB offline */
export function listRouter(Model) {
  const r = Router();
  r.get('/', async (req, res) => {
    try {
      res.json(await Model.list());
    } catch (err) {
      console.warn(`Showing sample ${Model.name}:`, err.message);
      res.json(
        [...samples[Model.name]]
          .sort((a, b) => a.order - b.order)
          .map((d, i) => ({ id: `${Model.name}-${i}`, ...d })),
      );
    }
  });
  return r;
}

/** Admin create / update / delete router. Mount behind requireAdmin. */
export function writeRouter(Model, schema, prepare = async (d) => d) {
  const r = Router();

  r.post('/', async (req, res) => {
    const doc = await Model.insert(await prepare(schema.parse(req.body)));
    res.status(201).json(doc);
  });

  r.put('/:id', checkId, async (req, res) => {
    const data = await prepare(schema.parse(req.body), req.params.id);
    const doc = await Model.update(req.params.id, data);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  });

  r.delete('/:id', checkId, async (req, res) => {
    if (!(await Model.remove(req.params.id))) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  });

  return r;
}

export { checkId };
