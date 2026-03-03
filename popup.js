// Gemini 3 Flash 모델을 호출하는 가장 정확한 경로입니다.
// 1. 모델명을 gemini-3-flash-preview로 변경합니다.
const API_KEY = "AIzaSyCq5cTu8RNwvBfGwHHzzSvm_pQsJiOtDLg"; 
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`;
// ... 상단 API_URL 설정은 동일 ...

// ... 상단 API_URL 설정 동일 ...

document.getElementById('checkBtn').addEventListener('click', async () => {
  const resultDiv = document.getElementById('result');
  resultDiv.innerHTML = "<div style='text-align:center;'>⚡ 분석 중...</div>";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const scriptResult = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.body.innerText 
    });

    const pageText = scriptResult[0].result.substring(0, 2500);
    
    // 프롬프트 수정: 논쟁 필요 여부 판단 추가
    const prompt = `
      서두에 인사말 없이 다음 형식으로만 답변할 것.
      1. 성향: [진보/중립/보수/해당없음 중 하나]
      2. 팩트 요약: [기사 핵심 팩트 2줄]
      3. 반대 시각: [정치/사회적 논쟁이 있는 경우에만 1줄 작성, 스포츠/단순정보 기사라면 오직 '없음'이라고만 적을 것]

      기사 내용: ${pageText}
    `;

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;

    // 성향 뱃지 색상 결정
    let biasClass = "bias-neutral";
    if (text.includes("진보")) biasClass = "bias-progressive";
    if (text.includes("보수")) biasClass = "bias-conservative";
    if (text.includes("해당없음")) biasClass = "bias-none"; // 단순 정보성 기사

    // 텍스트 가공
    let formattedText = text
      .replace("1. 성향:", `<span class="bias-badge ${biasClass}">`)
      .replace("2. 팩트 요약:", `</span><br><span class="section-title">📍 핵심 팩트</span>`);

    // '반대 시각'이 '없음'인 경우 아예 출력 안 함
    if (text.includes("3. 반대 시각: 없음") || text.includes("없음")) {
        formattedText = formattedText.split("3. 반대 시각:")[0];
    } else {
        formattedText = formattedText.replace("3. 반대 시각:", 
            `<div class="opposite-view"><span class="section-title" style="color:#e02424;">📢 반대편 시각</span>`) + "</div>";
    }

    resultDiv.innerHTML = formattedText;

  } catch (error) {
    resultDiv.innerText = "에러: " + error.message;
  }
});