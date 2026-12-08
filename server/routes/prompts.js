import { Router } from 'express';
import Prompt from '../models/Prompt.js';

const router = Router();

// Get all saved prompts (newest first)
router.get('/', async (req, res) => {
  try {
    const prompts = await Prompt.find().sort({ createdAt: -1 });
    res.json(prompts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save a new prompt
router.post('/', async (req, res) => {
  try {
    const { title, promptText, technique, systemPrompt, examples } = req.body;
    if (!title || !promptText) {
      return res.status(400).json({ error: 'Title and prompt are required.' });
    }
    const saved = await Prompt.create({ title, promptText, technique, systemPrompt, examples });
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a saved prompt
router.delete('/:id', async (req, res) => {
  try {
    await Prompt.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
