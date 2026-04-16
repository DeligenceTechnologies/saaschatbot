import { StateGraph, START, END } from "@langchain/langgraph";
import { retrieveRelevantChunks } from "../rag/retriever.js";
import { answerQuestion } from "../rag/answerQuestion.js";

const graphState = {
  query: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  organizationId: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  chatbotId: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  companyName: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  promptTemplate: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  conversationHistory: {
    value: (x, y) => y ?? x,
    default: () => []
  },
  retrievedChunks: {
    value: (x, y) => y ?? x,
    default: () => []
  },
  answer: {
    value: (x, y) => y ?? x,
    default: () => ""
  },
  usage: {
    value: (x, y) => y ?? x,
    default: () => ({
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      cachedTokens: 0,
      reasoningTokens: 0
    })
  }
};

async function retrieveNode(state) {
  const chunks = await retrieveRelevantChunks({
    organizationId: state.organizationId,
    chatbotId: state.chatbotId,
    query: state.query,
    topK: 3
  });

  return {
    retrievedChunks: chunks
  };
}

async function answerNode(state) {
  const result = await answerQuestion({
    companyName: state.companyName,
    promptTemplate: state.promptTemplate,
    query: state.query,
    retrievedChunks: state.retrievedChunks,
    conversationHistory: state.conversationHistory
  });

  return {
    answer: result.answer,
    usage: result.usage
  };
}

const builder = new StateGraph({
  channels: graphState
});

builder.addNode("retrieveNode", retrieveNode);
builder.addNode("answerNode", answerNode);

builder.addEdge(START, "retrieveNode");
builder.addEdge("retrieveNode", "answerNode");
builder.addEdge("answerNode", END);

export const chatbotGraph = builder.compile();