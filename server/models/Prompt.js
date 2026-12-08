import mongoose from 'mongoose';

const promptSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    promptText: { type: String, required: true },
    technique: {
      type: String,
      enum: ['zero-shot', 'few-shot', 'chain-of-thought'],
      default: 'zero-shot',
    },
    systemPrompt: { type: String, default: '' },
    examples: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Prompt', promptSchema);
