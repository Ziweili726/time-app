
import { GoogleGenAI, Type } from "@google/genai";
import { DayLog, Category } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeTimeUsage(logs: DayLog[], categories: Category[]): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  // Prepare data for prompt
  const categoryMap = categories.reduce((acc, cat) => {
    acc[cat.id] = cat.name;
    return acc;
  }, {} as Record<string, string>);

  const summary = logs.map(log => {
    const counts: Record<string, number> = {};
    log.slots.forEach(id => {
      if (id) {
        counts[id] = (counts[id] || 0) + 15; // 15 mins per slot
      }
    });
    
    const usage = Object.entries(counts).map(([id, mins]) => {
      return `${categoryMap[id] || '未知'}: ${mins}分钟`;
    }).join(", ");

    return `日期: ${log.date}, 感想: ${log.reflection || '无'}, 时间分布: [${usage}]`;
  }).join("\n");

  const prompt = `
    你是一个专业的时间管理和生活教练。以下是用户最近一段时间的时间使用记录：
    
    ${summary}
    
    请根据这些数据进行深度分析：
    1. 总结用户的时间分配倾向（例如：工作狂、平衡型、娱乐偏多等）。
    2. 分析其“每日感想”与时间分配的关联性。
    3. 提供至少3条具体的改进建议，帮助用户更高效或更平衡地生活。
    4. 语气要友好、鼓励且专业。
    
    请直接以Markdown格式返回分析结果。
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "未能生成分析报告。";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "分析过程中出现错误，请稍后再试。";
  }
}
