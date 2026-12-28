// Every coding plan on the board. Prices are US monthly billing; the AA plans
// page overrides them for the ids in AA_IDS. `runs` picks the benchmark runs that
// show what the plan's own coding model costs and solves.
const claude = r => r.name === 'Claude Code' && r.modelLabel.startsWith('Claude ')
const codex = r => r.name === 'Codex' && /^GPT-/.test(r.modelLabel) && !/Luna/.test(r.modelLabel)
const luna = r => r.name === 'Codex' && /Luna/.test(r.modelLabel)
// Antigravity bills Carbon at 3x list price, so the measured pool excludes it.
const gemini = r => r.name === 'Antigravity CLI' && /^Gemini /.test(r.modelLabel) && !/Carbon/.test(r.modelLabel)
const copilot = r => /^GitHub Copilot/.test(r.name) && /^MAI Code/.test(r.modelLabel)
const glm = r => r.name === 'ZCode' && r.modelLabel.startsWith('GLM-5.3-Flash')
const deepseek = r => r.name === 'DeepSeek Harness' && r.modelLabel.startsWith('DeepSeek V4.1 Flash')
// JetBrains lists Opus 5.5 as its newest Claude model.
const jetbrains = r => r.name === 'Claude Code' && r.modelLabel.startsWith('Claude Opus 5.5')

/** Plan slug to its id on the AA plans page. */
export const AA_IDS = {
  'claude-pro': 'claude-pro',
  'claude-max': 'claude-max',
  'claude-ultra': 'claude-ultra',
  'chatgpt-plus': 'chatgpt-plus',
  'chatgpt-pro-200': 'chatgpt',
  'chatgpt-free': 'chatgpt-free',
  'google-pro': 'gemini-advanced',
  'google-ultra': 'gemini-ultra',
}

const row = (slug, name, company, price, runs) => ({ slug, name, company, price, runs })

export const PLANS = [
  row('claude-pro', 'Claude Pro', 'Anthropic', 20, claude),
  row('claude-max', 'Claude Max', 'Anthropic', 100, claude),
  row('claude-ultra', 'Claude Ultra', 'Anthropic', 200, claude),
  row('chatgpt-plus', 'ChatGPT Plus', 'OpenAI', 20, codex),
  row('chatgpt-pro-100', 'ChatGPT Pro', 'OpenAI', 100, codex),
  row('chatgpt-pro-200', 'ChatGPT Pro', 'OpenAI', 200, codex),
  row('chatgpt-free', 'ChatGPT Free', 'OpenAI', 0, luna),
  row('google-pro', 'Google AI Pro', 'Google', 19.99, gemini),
  row('google-ultra', 'Google AI Ultra', 'Google', 199.99, gemini),
  row('copilot-pro', 'Copilot Pro', 'GitHub', 10, copilot),
  row('copilot-pro-plus', 'Copilot Pro+', 'GitHub', 39, copilot),
  row('copilot-max', 'Copilot Max', 'GitHub', 100, copilot),
  row('glm-lite', 'GLM Lite', 'Z.ai', 18, glm),
  row('glm-pro', 'GLM Pro', 'Z.ai', 80, glm),
  row('glm-max', 'GLM Max', 'Z.ai', 168, glm),
  row('opencode-go', 'OpenCode Go', 'OpenCode', 10, deepseek),
  row('opencode-go-plus', 'OpenCode Go Plus', 'OpenCode', 40, deepseek),
  row('jetbrains-free', 'JetBrains AI Free', 'JetBrains', 0, jetbrains),
  row('jetbrains-pro', 'JetBrains AI Pro', 'JetBrains', 10, jetbrains),
  row('jetbrains-ultimate', 'JetBrains AI Ultimate', 'JetBrains', 30, jetbrains),
]

export const LOGOS = {
  Anthropic: 'anthropic', OpenAI: 'openai', Google: 'google', GitHub: 'github',
  'Z.ai': 'zai', OpenCode: 'opencode', JetBrains: 'jetbrains',
}
