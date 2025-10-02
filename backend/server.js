const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// OpenAI setup
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Generate AI prompts based on parameters
const generatePrompt = (formData) => {
  const { projectName, tokenTicker, description, category, contentType, tone } = formData;
  
  const baseContext = `Project: ${projectName}${tokenTicker ? ` (${tokenTicker})` : ''}
Category: ${category}
Description: ${description}`;

  if (contentType === 'posts') {
    switch (tone) {
      case 'technical':
        return `${baseContext}

Generate 5 promotional tweets about this crypto project that sound technical and authoritative. Use blockchain buzzwords like 'composability', 'modular architecture', 'infrastructure layer', 'decentralized', 'trustless', 'permissionless', 'scalable', etc. Make it sound educational but clearly promotional. Each tweet should be 200-280 characters. Include @${projectName.toLowerCase().replace(/\s/g, '')} handle. Add relevant emojis. Return ONLY the tweets, one per line, no numbering.`;

      case 'hype':
        return `${baseContext}

Generate 5 extremely bullish and hype promotional tweets about this crypto project. Use phrases like 'generational wealth', 'early to the party', 'undervalued gem', 'massive potential', 'game changer', '100x potential', etc. Sound excited and confident about returns. Each tweet should be 200-280 characters. Include @${projectName.toLowerCase().replace(/\s/g, '')} handle. Use fire and rocket emojis. Return ONLY the tweets, one per line, no numbering.`;

      case 'casual':
        return `${baseContext}

Generate 5 casual, friendly promotional tweets about this crypto project. Sound like a community member who genuinely believes in the project. Use phrases like 'really excited about', 'been watching this', 'community is amazing', 'team is building', etc. Each tweet should be 200-280 characters. Include @${projectName.toLowerCase().replace(/\s/g, '')} handle. Add casual emojis. Return ONLY the tweets, one per line, no numbering.`;

      case 'meme':
        return `${baseContext}

Generate 5 meme-style promotional tweets about this crypto project. Be funny, use crypto meme culture, references to 'wagmi', 'gm', 'ser', 'wen moon', 'few understand', etc. Each tweet should be 200-280 characters. Include @${projectName.toLowerCase().replace(/\s/g, '')} handle. Use meme-appropriate emojis. Return ONLY the tweets, one per line, no numbering.`;

      default:
        return `${baseContext}

Generate 5 promotional tweets about this project. Each should be 200-280 characters. Include @${projectName.toLowerCase().replace(/\s/g, '')} handle. Add relevant emojis. Return ONLY the tweets, one per line, no numbering.`;
    }
  } else { // comments
    switch (tone) {
      case 'technical':
        return `${baseContext}

Generate 5 short technical comments about this crypto project. Use phrases like 'strong fundamentals', 'solid architecture', 'innovative solution', 'technically sound', etc. Each comment should be 50-150 characters. Keep it concise but authoritative. Return ONLY the comments, one per line, no numbering.`;

      case 'hype':
        return `${baseContext}

Generate 5 short bullish hype comments about this project${tokenTicker ? ` and ${tokenTicker}` : ''}. Sound excited and confident. Use phrases like 'will make me rich', 'no second best', 'szn incoming', 'huge potential', 'moon mission', 'early af', etc. Each comment should be 50-150 characters. Use rocket and fire emojis. Return ONLY the comments, one per line, no numbering.`;

      case 'casual':
        return `${baseContext}

Generate 5 short casual comments about this project. Sound friendly and genuine. Use phrases like 'love this project', 'bullish on this', 'great team', 'excited to see where this goes', etc. Each comment should be 50-150 characters. Add casual emojis. Return ONLY the comments, one per line, no numbering.`;

      case 'meme':
        return `${baseContext}

Generate 5 short meme-style comments about this project. Be funny and use crypto meme language. Phrases like 'few understand', 'ngmi if you sleep on this', 'ser this is it', 'wen lambo', etc. Each comment should be 50-150 characters. Use meme emojis. Return ONLY the comments, one per line, no numbering.`;

      default:
        return `${baseContext}

Generate 5 short comments about this project. Each should be 50-150 characters. Return ONLY the comments, one per line, no numbering.`;
    }
  }
};

// API Routes

// Generate yaps
app.post('/api/generate', async (req, res) => {
  try {
    const formData = req.body;
    const prompt = generatePrompt(formData);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a crypto marketing expert who generates authentic promotional content for Web3 projects. Generate exactly what is asked with no additional commentary or formatting.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.9,
      max_tokens: 1000
    });

    const generatedText = completion.choices[0].message.content.trim();
    const yaps = generatedText.split('\n').filter(line => line.trim().length > 0);

    res.json({ yaps });
  } catch (error) {
    console.error('Generation error:', error);
    res.status(500).json({ error: 'Failed to generate yaps', details: error.message });
  }
});

// Get all projects
app.get('/api/projects', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Create project
app.post('/api/projects', async (req, res) => {
  try {
    const { projectName, tokenTicker, description, category, contentType, tone } = req.body;
    
    const { data, error } = await supabase
      .from('projects')
      .insert([{
        project_name: projectName,
        token_ticker: tokenTicker,
        description: description,
        category: category,
        preferred_tone: tone,
        preferred_type: contentType
      }])
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Delete project
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// Get all favorites
app.get('/api/favorites', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('favorites')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Failed to fetch favorites' });
  }
});

// Create favorite
app.post('/api/favorites', async (req, res) => {
  try {
    const { project_id, yap_text, type } = req.body;
    
    const { data, error } = await supabase
      .from('favorites')
      .insert([{
        project_id: project_id,
        yap_text: yap_text,
        type: type
      }])
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Create favorite error:', error);
    res.status(500).json({ error: 'Failed to save favorite' });
  }
});

// Delete favorite
app.delete('/api/favorites/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error('Delete favorite error:', error);
    res.status(500).json({ error: 'Failed to delete favorite' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  console.log('Connected to Supabase!');
});