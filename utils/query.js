import OpenAI from "openai";
import dotenv from "dotenv";
import { readFile } from "fs/promises";
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import axios from 'axios';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const client = new OpenAI({
    apiKey: process.env.MOONSHOT_API_KEY,
    baseURL: process.env.MOONSHOT_BASE_URL || "https://api.moonshot.cn/v1"
});

// Use absolute path to avoid path resolution issues
const systemPromptPath = join(__dirname, "..", "prompts", "system.md");
const data = await readFile(systemPromptPath, "utf-8");

// Agent name mapping for backend/logging (concise names to hide internal structure)
const agentDisplayNames = {
    supervisor: "coordinator",
    retrieval: "search",
    summarization: "summary", 
    emotion: "empathy",
    tags: "categorize",
    enhancement: "improve",
    memory: "context",
    report: "analyze",
    monitor: "track"
};

// Function to get display name for agent
function getAgentDisplayName(agentName) {
    return agentDisplayNames[agentName] || "processor";
}

// Backend API Tools for AI Agents
class BackendTools {
    constructor(baseURL = `http://localhost:${process.env.PORT || 3000}`) {
        this.baseURL = baseURL;
        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
                'x-test-mode': 'true' // Enable test mode for internal tool calls
            }
        });
    }

    // Set authentication headers for API calls
    setAuth(userId, authToken) {
        // For internal tool calls, we override the test user with actual user data
        this.axiosInstance.defaults.headers.common['x-test-mode'] = 'true';
        this.axiosInstance.defaults.headers.common['x-user-id'] = userId;
    }

    // Journal API Tools
    async createJournal(title = "untitled", content = "") {
        try {
            const response = await this.axiosInstance.post('/api/journals', { title, content });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getJournalById(id) {
        try {
            const response = await this.axiosInstance.get(`/api/journals/${id}`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getJournalHistory(limit = 10, page = 1) {
        try {
            const response = await this.axiosInstance.get('/api/journals', {
                params: { limit, page }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async updateJournal(id, title, content) {
        try {
            const response = await this.axiosInstance.put(`/api/journals/${id}`, { title, content });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async searchJournals(keyword, tags = '', from = null, to = null) {
        try {
            const params = { keyword };
            if (tags) params.tags = tags;
            if (from) params.from = from;
            if (to) params.to = to;
            
            const response = await this.axiosInstance.get('/api/journals/search', { params });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async addTagsToJournal(journalId, tags) {
        try {
            const response = await this.axiosInstance.post('/api/journals/tags', { journalId, tags });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async removeTagsFromJournal(journalId, tags) {
        try {
            const response = await this.axiosInstance.delete('/api/journals/tags', { 
                data: { journalId, tags }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getJournalVersions(id, limit = 10, page = 1) {
        try {
            const response = await this.axiosInstance.get(`/api/journals/versions/${id}`, {
                params: { limit, page }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async setJournalVersion(id, versionId) {
        try {
            const response = await this.axiosInstance.post(`/api/journals/versions/${id}`, { versionId });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async renameJournal(id, name) {
        try {
            const response = await this.axiosInstance.post(`/api/journals/rename/${id}`, { name });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async deleteJournal(id) {
        try {
            const response = await this.axiosInstance.delete(`/api/journals/delete/${id}`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    // Chat API Tools
    async createChat() {
        try {
            const response = await this.axiosInstance.post('/api/chats');
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getChatById(id) {
        try {
            const response = await this.axiosInstance.get(`/api/chats/${id}`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getChatHistory(limit = 10, page = 1) {
        try {
            const response = await this.axiosInstance.get('/api/chats', {
                params: { limit, page }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async updateChatName(id, name) {
        try {
            const response = await this.axiosInstance.post(`/api/chats/rename/${id}`, { name });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async deleteChat(id) {
        try {
            const response = await this.axiosInstance.delete(`/api/chats/delete/${id}`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    // RAG Memory API Tools
    async createMemory(memoryType, title, content, metadata = {}, tags = []) {
        try {
            const response = await this.axiosInstance.post('/api/rag', {
                memoryType,
                title,
                content,
                metadata,
                tags
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getUserMemories(memoryType = null, limit = 50, page = 1, sortBy = 'relevanceScore') {
        try {
            const params = { limit, page, sortBy };
            if (memoryType) params.memoryType = memoryType;
            
            const response = await this.axiosInstance.get('/api/rag', { params });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getMemoryById(id) {
        try {
            const response = await this.axiosInstance.get(`/api/rag/${id}`);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async updateMemory(id, updateData) {
        try {
            const response = await this.axiosInstance.put(`/api/rag/${id}`, updateData);
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async searchMemories(query, memoryType = null, tags = null, limit = 20, minRelevance = 0.3) {
        try {
            const params = { query, limit, minRelevance };
            if (memoryType) params.memoryType = memoryType;
            if (tags) params.tags = tags;
            
            const response = await this.axiosInstance.get('/api/rag/search', { params });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getMemoriesByType(type, limit = 50, page = 1) {
        try {
            const response = await this.axiosInstance.get(`/api/rag/type/${type}`, {
                params: { limit, page }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async addTagsToMemory(id, tags) {
        try {
            const response = await this.axiosInstance.post(`/api/rag/${id}/tags`, { tags });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async removeTagsFromMemory(id, tags) {
        try {
            const response = await this.axiosInstance.delete(`/api/rag/${id}/tags`, { 
                data: { tags }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async deleteMemory(id, permanent = false) {
        try {
            const response = await this.axiosInstance.delete(`/api/rag/${id}`, {
                params: { permanent }
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getMemoryStats() {
        try {
            const response = await this.axiosInstance.get('/api/rag/stats');
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    // Enhanced Journal Tools
    async searchChatHistory(keyword, limit = 20, page = 1, dateFrom = null, dateTo = null) {
        try {
            const params = { keyword, limit, page };
            if (dateFrom) params.from = dateFrom;
            if (dateTo) params.to = dateTo;
            
            const response = await this.axiosInstance.get('/api/chats/search', { params });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getMultipleJournals(journalIds) {
        try {
            const response = await this.axiosInstance.post('/api/journals/bulk', { ids: journalIds });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async partialUpdateJournal(id, selectedText, newText, operation = 'replace') {
        try {
            const response = await this.axiosInstance.patch(`/api/journals/${id}/partial`, {
                selectedText,
                newText,
                operation // 'replace', 'insert_before', 'insert_after', 'append', 'prepend'
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async bulkUpdateJournals(updates) {
        try {
            // updates: [{ id, selectedText?, newText?, operation? }]
            const response = await this.axiosInstance.patch('/api/journals/bulk-update', { updates });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async analyzeJournalPatterns(journalIds, analysisType = 'mood') {
        try {
            const response = await this.axiosInstance.post('/api/journals/analyze', {
                journalIds,
                analysisType // 'mood', 'themes', 'progress', 'sentiment'
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getJournalsByDateRange(startDate, endDate, tags = null) {
        try {
            const params = { startDate, endDate };
            if (tags) params.tags = tags;
            
            const response = await this.axiosInstance.get('/api/journals/date-range', { params });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async createJournalTemplate(name, structure, defaultContent = '') {
        try {
            const response = await this.axiosInstance.post('/api/journals/templates', {
                name,
                structure,
                defaultContent
            });
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    async getJournalTemplates() {
        try {
            const response = await this.axiosInstance.get('/api/journals/templates');
            return { success: true, data: response.data };
        } catch (error) {
            return { success: false, error: error.response?.data?.message || error.message };
        }
    }

    // Tool execution function for AI agents
    async executeTool(toolName, params) {
        switch (toolName) {
            // Journal tools
            case 'create_journal':
                return await this.createJournal(params.title, params.content);
            case 'get_journal':
                return await this.getJournalById(params.id);
            case 'get_journal_history':
                return await this.getJournalHistory(params.limit, params.page);
            case 'update_journal':
                return await this.updateJournal(params.id, params.title, params.content);
            case 'search_journals':
                return await this.searchJournals(params.keyword, params.tags, params.from, params.to);
            case 'add_tags':
                return await this.addTagsToJournal(params.journalId, params.tags);
            case 'remove_tags':
                return await this.removeTagsFromJournal(params.journalId, params.tags);
            case 'get_journal_versions':
                return await this.getJournalVersions(params.id, params.limit, params.page);
            case 'set_journal_version':
                return await this.setJournalVersion(params.id, params.versionId);
            case 'rename_journal':
                return await this.renameJournal(params.id, params.name);
            case 'delete_journal':
                return await this.deleteJournal(params.id);
            
            // Enhanced Journal tools
            case 'get_multiple_journals':
                return await this.getMultipleJournals(params.journalIds);
            case 'partial_update_journal':
                return await this.partialUpdateJournal(params.id, params.selectedText, params.newText, params.operation);
            case 'bulk_update_journals':
                return await this.bulkUpdateJournals(params.updates);
            case 'analyze_journal_patterns':
                return await this.analyzeJournalPatterns(params.journalIds, params.analysisType);
            case 'get_journals_by_date_range':
                return await this.getJournalsByDateRange(params.startDate, params.endDate, params.tags);
            case 'create_journal_template':
                return await this.createJournalTemplate(params.name, params.structure, params.defaultContent);
            case 'get_journal_templates':
                return await this.getJournalTemplates();
            
            // Chat tools
            case 'create_chat':
                return await this.createChat();
            case 'get_chat':
                return await this.getChatById(params.id);
            case 'get_chat_history':
                return await this.getChatHistory(params.limit, params.page);
            case 'update_chat_name':
                return await this.updateChatName(params.id, params.name);
            case 'delete_chat':
                return await this.deleteChat(params.id);
            case 'search_chat_history':
                return await this.searchChatHistory(params.keyword, params.limit, params.page, params.dateFrom, params.dateTo);
            
            // RAG Memory tools
            case 'create_memory':
                return await this.createMemory(params.memoryType, params.title, params.content, params.metadata, params.tags);
            case 'get_user_memories':
                return await this.getUserMemories(params.memoryType, params.limit, params.page, params.sortBy);
            case 'get_memory':
                return await this.getMemoryById(params.id);
            case 'update_memory':
                return await this.updateMemory(params.id, params.updateData);
            case 'search_memories':
                return await this.searchMemories(params.query, params.memoryType, params.tags, params.limit, params.minRelevance);
            case 'get_memories_by_type':
                return await this.getMemoriesByType(params.type, params.limit, params.page);
            case 'add_memory_tags':
                return await this.addTagsToMemory(params.id, params.tags);
            case 'remove_memory_tags':
                return await this.removeTagsFromMemory(params.id, params.tags);
            case 'delete_memory':
                return await this.deleteMemory(params.id, params.permanent);
            case 'get_memory_stats':
                return await this.getMemoryStats();
            
            default:
                return { success: false, error: `Unknown tool: ${toolName}` };
        }
    }

    // Get available tools for agents
    getAvailableTools() {
        return {
            journal_tools: [
                'create_journal',
                'get_journal', 
                'get_journal_history',
                'update_journal',
                'search_journals',
                'add_tags',
                'remove_tags',
                'get_journal_versions',
                'set_journal_version',
                'rename_journal',
                'delete_journal',
                'get_multiple_journals',
                'partial_update_journal',
                'bulk_update_journals',
                'analyze_journal_patterns',
                'get_journals_by_date_range',
                'create_journal_template',
                'get_journal_templates'
            ],
            chat_tools: [
                'create_chat',
                'get_chat',
                'get_chat_history', 
                'update_chat_name',
                'delete_chat',
                'search_chat_history'
            ],
            memory_tools: [
                'create_memory',
                'get_user_memories',
                'get_memory',
                'update_memory',
                'search_memories',
                'get_memories_by_type',
                'add_memory_tags',
                'remove_memory_tags',
                'delete_memory',
                'get_memory_stats'
            ]
        };
    }

    // Tool descriptions for AI agents
    getToolDescriptions() {
        return {
            // Journal tools
            create_journal: "Create a new journal entry. Params: {title: string, content: string}",
            get_journal: "Get a specific journal by ID. Params: {id: string}",
            get_journal_history: "Get user's journal history. Params: {limit?: number, page?: number}",
            update_journal: "Update an existing journal. Params: {id: string, title: string, content: string}",
            search_journals: "Search journals by keyword and filters. Params: {keyword: string, tags?: string, from?: date, to?: date}",
            add_tags: "Add tags to a journal. Params: {journalId: string, tags: string[]}",
            remove_tags: "Remove tags from a journal. Params: {journalId: string, tags: string[]}",
            get_journal_versions: "Get version history of a journal. Params: {id: string, limit?: number, page?: number}",
            set_journal_version: "Restore a journal to a specific version. Params: {id: string, versionId: string}",
            rename_journal: "Rename a journal. Params: {id: string, name: string}",
            delete_journal: "Delete a journal. Params: {id: string}",
            
            // Enhanced Journal tools
            get_multiple_journals: "Get multiple journals by IDs. Params: {journalIds: string[]}",
            partial_update_journal: "Update specific text in a journal. Params: {id: string, selectedText: string, newText: string, operation?: 'replace'|'insert_before'|'insert_after'|'append'|'prepend'}",
            bulk_update_journals: "Update multiple journals at once. Params: {updates: [{id: string, selectedText?: string, newText?: string, operation?: string}]}",
            analyze_journal_patterns: "Analyze patterns in journals. Params: {journalIds: string[], analysisType?: 'mood'|'themes'|'progress'|'sentiment'}",
            get_journals_by_date_range: "Get journals within date range. Params: {startDate: string, endDate: string, tags?: string}",
            create_journal_template: "Create a journal template. Params: {name: string, structure: object, defaultContent?: string}",
            get_journal_templates: "Get available journal templates. Params: {}",
            
            // Chat tools
            create_chat: "Create a new chat session. Params: {}",
            get_chat: "Get a specific chat by ID. Params: {id: string}",
            get_chat_history: "Get user's chat history. Params: {limit?: number, page?: number}",
            update_chat_name: "Update chat name. Params: {id: string, name: string}",
            delete_chat: "Delete a chat. Params: {id: string}",
            search_chat_history: "Search chat history by keyword. Params: {keyword: string, limit?: number, page?: number, dateFrom?: string, dateTo?: string}",
            
            // Memory/RAG tools
            create_memory: "Create a new memory entry. Params: {memoryType: string, title: string, content: string, metadata?: object, tags?: string[]}",
            get_user_memories: "Get all user memories. Params: {memoryType?: string, limit?: number, page?: number, sortBy?: string}",
            get_memory: "Get a specific memory by ID. Params: {id: string}",
            update_memory: "Update an existing memory. Params: {id: string, updateData: object}",
            search_memories: "Search memories by query. Params: {query: string, memoryType?: string, tags?: string, limit?: number, minRelevance?: number}",
            get_memories_by_type: "Get memories by type. Params: {type: string, limit?: number, page?: number}",
            add_memory_tags: "Add tags to a memory. Params: {id: string, tags: string[]}",
            remove_memory_tags: "Remove tags from a memory. Params: {id: string, tags: string[]}",
            delete_memory: "Delete a memory. Params: {id: string, permanent?: boolean}",
            get_memory_stats: "Get memory statistics for user. Params: {}"
        };
    }
}

// Global backend tools instance
let backendTools = null;

// Standardize and validate response structure with proper tag pairing
function standardizeResponseStructure(response) {
    if (!response || typeof response !== 'string') {
        return response;
    }

    let standardizedResponse = response;
    
    // Define standard system tags that need to be properly paired
    const systemTags = [
        'thinking', 'start', 'complete', 'error', 'e', 'analysis', 
        'process', 'result', 'summary', 'action', 'response'
    ];
    
    // For each system tag, ensure proper pairing and ordering
    systemTags.forEach(tag => {
        const openTag = `<${tag}>`;
        const closeTag = `</${tag}>`;
        
        // Find all occurrences of opening and closing tags
        const openMatches = [...standardizedResponse.matchAll(new RegExp(`<${tag}>`, 'gi'))];
        const closeMatches = [...standardizedResponse.matchAll(new RegExp(`</${tag}>`, 'gi'))];
        
        // If we have mismatched tags, fix them
        if (openMatches.length !== closeMatches.length) {
            console.warn(`⚠️ Mismatched ${tag} tags detected. Open: ${openMatches.length}, Close: ${closeMatches.length}`);
            
            // If more opening tags than closing tags, add missing closing tags
            if (openMatches.length > closeMatches.length) {
                const missing = openMatches.length - closeMatches.length;
                for (let i = 0; i < missing; i++) {
                    standardizedResponse += closeTag;
                }
            }
            
            // If more closing tags than opening tags, add missing opening tags at the beginning
            if (closeMatches.length > openMatches.length) {
                const missing = closeMatches.length - openMatches.length;
                for (let i = 0; i < missing; i++) {
                    standardizedResponse = openTag + standardizedResponse;
                }
            }
        }
        
        // Ensure opening tags come before closing tags
        const openPositions = openMatches.map(match => match.index);
        const closePositions = closeMatches.map(match => match.index);
        
        // Check if any closing tag comes before its corresponding opening tag
        openPositions.forEach((openPos, index) => {
            if (closePositions[index] && closePositions[index] < openPos) {
                console.warn(`⚠️ Closing tag </${tag}> appears before opening tag <${tag}>`);
                // This would require more complex restructuring - log for now
            }
        });
    });
    
    return standardizedResponse;
}

// Enhanced response cleaner with structure validation
function validateAndCleanResponse(agentResponse, agentName = 'unknown') {
    if (!agentResponse || typeof agentResponse !== 'string') {
        return agentResponse;
    }
    
    let cleanedResponse = agentResponse;
    
    // Step 1: Standardize structure first
    cleanedResponse = standardizeResponseStructure(cleanedResponse);
    
    // Step 2: Clean up tag formatting
    // Remove backticks around hashtags: `#tag` → #tag (including hyphens and underscores)
    cleanedResponse = cleanedResponse.replace(/`(#[\w-]+)`/g, '$1');
    // Remove quotes around hashtags: '#tag' → #tag (including hyphens and underscores)  
    cleanedResponse = cleanedResponse.replace(/'(#[\w-]+)'/g, '$1');
    
    // Step 3: Validate critical system tags are properly paired
    const criticalTags = ['thinking', 'start', 'complete', 'error'];
    let hasErrors = false;
    
    criticalTags.forEach(tag => {
        const openCount = (cleanedResponse.match(new RegExp(`<${tag}>`, 'gi')) || []).length;
        const closeCount = (cleanedResponse.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
        
        if (openCount !== closeCount) {
            console.error(`❌ Agent ${agentName}: Mismatched ${tag} tags (${openCount} open, ${closeCount} close)`);
            hasErrors = true;
        }
    });
    
    // Step 4: Ensure system tags are in English
    const translatedPatterns = [
        { pattern: /<开始>/g, replacement: '<start>' },
        { pattern: /<\/开始>/g, replacement: '</start>' },
        { pattern: /<完成>/g, replacement: '<complete>' },
        { pattern: /<\/完成>/g, replacement: '</complete>' },
        { pattern: /<思考>/g, replacement: '<thinking>' },
        { pattern: /<\/思考>/g, replacement: '</thinking>' },
        { pattern: /<错误>/g, replacement: '<error>' },
        { pattern: /<\/错误>/g, replacement: '</error>' },
        { pattern: /<结束>/g, replacement: '<end>' },
        { pattern: /<\/结束>/g, replacement: '</end>' },
        // Spanish
        { pattern: /<inicio>/g, replacement: '<start>' },
        { pattern: /<\/inicio>/g, replacement: '</start>' },
        { pattern: /<completo>/g, replacement: '<complete>' },
        { pattern: /<\/completo>/g, replacement: '</complete>' },
        { pattern: /<pensamiento>/g, replacement: '<thinking>' },
        { pattern: /<\/pensamiento>/g, replacement: '</thinking>' },
        // French
        { pattern: /<début>/g, replacement: '<start>' },
        { pattern: /<\/début>/g, replacement: '</start>' },
        { pattern: /<complet>/g, replacement: '<complete>' },
        { pattern: /<\/complet>/g, replacement: '</complete>' },
        { pattern: /<pensée>/g, replacement: '<thinking>' },
        { pattern: /<\/pensée>/g, replacement: '</thinking>' }
    ];
    
    translatedPatterns.forEach(({ pattern, replacement }) => {
        if (pattern.test(cleanedResponse)) {
            console.warn(`⚠️ Agent ${agentName}: Translating system tag back to English`);
            cleanedResponse = cleanedResponse.replace(pattern, replacement);
        }
    });
    
    // Log structure validation result
    if (!hasErrors) {
        console.log(`✅ Agent ${agentName}: Response structure validated successfully`);
    }
    
    return cleanedResponse;
}

// Process structured agent response for backend actions
function processStructuredResponse(agentResponse, agentName = 'unknown') {
    try {
        // First validate and standardize the response structure
        let cleanedResponse = validateAndCleanResponse(agentResponse, agentName);
        
        // Look for structured data markers in the response
        const structuredDataMatch = cleanedResponse.match(/\<\!--STRUCTURED_DATA_START\--\>([\s\S]*?)\<\!--STRUCTURED_DATA_END\--\>/);
        
        if (structuredDataMatch) {
            const structuredData = JSON.parse(structuredDataMatch[1]);
            const userResponse = cleanedResponse.replace(structuredDataMatch[0], '').trim();
            
            return {
                userResponse: userResponse,
                structuredData: structuredData,
                hasStructuredData: true
            };
        }
        
        return {
            userResponse: cleanedResponse,
            structuredData: null,
            hasStructuredData: false
        };
    } catch (error) {
        console.error(`Error processing structured response for ${agentName}:`, error);
        // Return validated response even if structured data parsing fails
        const fallbackResponse = validateAndCleanResponse(agentResponse, agentName);
        return {
            userResponse: fallbackResponse,
            structuredData: null,
            hasStructuredData: false
        };
    }
}

// Strip markdown formatting from content within system tags
function stripMarkdownFromSystemTags(response) {
    if (!response || typeof response !== 'string') {
        return response;
    }
    
    // Define system tags that should have pure text content
    const systemTags = ['thinking', 'start', 'end', 'complete', 'error', 'e', 'analysis', 
                       'process', 'result', 'summary', 'action', 'response'];
    
    let cleanedResponse = response;
    
    // Process each system tag
    for (const tag of systemTags) {
        // Find all occurrences of the tag and clean its content
        const tagPattern = new RegExp(`(<${tag}>)([\s\S]*?)(<\/${tag}>)`, 'gi');
        
        cleanedResponse = cleanedResponse.replace(tagPattern, (match, openTag, content, closeTag) => {
            // Strip markdown formatting from the content - BE AGGRESSIVE
            let cleanContent = content;
            
            // Remove ALL markdown headers (#, ##, ###, ####, #####, ######)
            cleanContent = cleanContent.replace(/^#{1,6}\s*/gm, '');
            
            // Remove ALL bold formatting (**text**, __text__)
            cleanContent = cleanContent.replace(/\*\*(.*?)\*\*/g, '$1');
            cleanContent = cleanContent.replace(/__(.*?)__/g, '$1');
            
            // Remove ALL italic formatting (*text*, _text_)
            cleanContent = cleanContent.replace(/\*(.*?)\*/g, '$1');
            cleanContent = cleanContent.replace(/_(.*?)_/g, '$1');
            
            // Remove strikethrough (~~text~~)
            cleanContent = cleanContent.replace(/~~(.*?)~~/g, '$1');
            
            // Remove ALL inline code (`text`) - but preserve hashtags like #memory
            cleanContent = cleanContent.replace(/`([^`]*)`/g, (match, code) => {
                // Keep hashtags but remove backticks
                if (code.match(/^#[\w-]+$/)) {
                    return code; // Keep hashtag without backticks
                }
                return code; // Remove backticks but keep content
            });
            
            // Remove ALL markdown links [text](url) -> text
            cleanContent = cleanContent.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
            
            // Remove ALL markdown reference links [text][ref] -> text
            cleanContent = cleanContent.replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
            
            // Remove ALL autolinks <url> -> url
            cleanContent = cleanContent.replace(/<(https?:\/\/[^>]+)>/g, '$1');
            
            // Remove ALL markdown lists (-, *, +)
            cleanContent = cleanContent.replace(/^[\s]*[-*+]\s*/gm, '');
            
            // Remove ALL numbered lists (1., 2., etc)
            cleanContent = cleanContent.replace(/^[\s]*\d+\.\s*/gm, '');
            
            // Remove ALL blockquotes (> text)
            cleanContent = cleanContent.replace(/^[\s]*>\s*/gm, '');
            
            // Remove ALL horizontal rules (---, ***, ___)
            cleanContent = cleanContent.replace(/^[\s]*(-{3,}|\*{3,}|_{3,})[\s]*$/gm, '');
            
            // Remove ALL tables | text | text |
            cleanContent = cleanContent.replace(/^\|.*\|$/gm, '');
            cleanContent = cleanContent.replace(/^\|[\s\-:]*\|$/gm, ''); // Table separators
            
            // Remove ALL task lists - [ ] and - [x]
            cleanContent = cleanContent.replace(/^[\s]*-?\s*\[[\sx]\]\s*/gm, '');
            
            // Remove ALL emphasis with underscores or asterisks
            cleanContent = cleanContent.replace(/[_*]{1,3}([^_*]+)[_*]{1,3}/g, '$1');
            
            // Remove ALL escape characters
            cleanContent = cleanContent.replace(/\\(.)/g, '$1');
            
            // AGGRESSIVELY remove special characters that shouldn't be in system tags
            // Remove standalone markdown characters at start of lines
            cleanContent = cleanContent.replace(/^[\s]*[#*=\-_~`]+[\s]*/gm, '');
            
            // Remove excessive punctuation sequences
            cleanContent = cleanContent.replace(/[#*=\-_~`]{2,}/g, '');
            
            // Clean up whitespace but preserve basic structure
            cleanContent = cleanContent.replace(/\n\s*\n\s*\n/g, '\n\n'); // Max 2 newlines
            cleanContent = cleanContent.replace(/^\s+|\s+$/g, ''); // Trim start/end
            cleanContent = cleanContent.replace(/[ \t]{2,}/g, ' '); // Normalize spaces
            
            return openTag + cleanContent + closeTag;
        });
    }
    
    return cleanedResponse;
}

// Validate system tags for markdown violations and log issues
function validateSystemTagsClean(response, agentName = 'unknown') {
    if (!response || typeof response !== 'string') {
        return;
    }
    
    const systemTags = ['thinking', 'start', 'end', 'complete', 'error', 'e', 'analysis', 
                       'process', 'result', 'summary', 'action', 'response'];
    
    const markdownPatterns = [
        { name: 'Headers', pattern: /^#{1,6}\s/, flags: 'm' },
        { name: 'Bold', pattern: /\*\*.*?\*\*|__.*?__/, flags: 'g' },
        { name: 'Italic', pattern: /\*.*?\*|_.*?_/, flags: 'g' },
        { name: 'Lists', pattern: /^[\s]*[-*+]\s/gm, flags: 'm' },
        { name: 'Numbered Lists', pattern: /^[\s]*\d+\.\s/gm, flags: 'm' },
        { name: 'Code', pattern: /`.*?`/, flags: 'g' },
        { name: 'Links', pattern: /\[.*?\]\(.*?\)/, flags: 'g' },
        { name: 'Special Chars', pattern: /[#*=\-_~`]{2,}/, flags: 'g' }
    ];
    
    for (const tag of systemTags) {
        const tagPattern = new RegExp(`(<${tag}>)([\s\S]*?)(<\/${tag}>)`, 'gi');
        const matches = response.matchAll(tagPattern);
        
        for (const match of matches) {
            const content = match[2];
            
            for (const mdPattern of markdownPatterns) {
                const violations = content.match(new RegExp(mdPattern.pattern, mdPattern.flags));
                if (violations) {
                    console.warn(`[MARKDOWN VIOLATION] Agent: ${agentName}, Tag: <${tag}>, Pattern: ${mdPattern.name}, Violations:`, violations);
                }
            }
        }
    }
}

// Clean response for backend consumption (remove JSON and code blocks)
function cleanResponseForBackend(agentResponse, agentName = 'unknown') {
    // First validate and standardize structure
    let cleanedResponse = validateAndCleanResponse(agentResponse, agentName);
    
    // Validate for markdown violations BEFORE cleaning (for debugging)
    validateSystemTagsClean(cleanedResponse, agentName);
    
    // Strip markdown formatting from system tags content
    cleanedResponse = stripMarkdownFromSystemTags(cleanedResponse);
    
    // Final validation to ensure no markdown remains (for debugging)
    validateSystemTagsClean(cleanedResponse, agentName + '_AFTER_CLEANING');
    
    // Remove JSON code blocks
    cleanedResponse = cleanedResponse.replace(/```json[\s\S]*?```/g, '');
    
    // Remove general code blocks
    cleanedResponse = cleanedResponse.replace(/```[\s\S]*?```/g, '');
    
    // Remove inline code
    cleanedResponse = cleanedResponse.replace(/`[^`]+`/g, (match) => {
        // Keep hashtags but remove other inline code
        if (match.match(/`#[\w-]+`/)) {
            return match.replace(/`/g, '');
        }
        return '';
    });
    
    // Remove JSON objects/arrays (simple detection)
    cleanedResponse = cleanedResponse.replace(/\{[^{}]*"[^"]*"[^{}]*\}/g, '');
    cleanedResponse = cleanedResponse.replace(/\[[^\[\]]*"[^"]*"[^\[\]]*\]/g, '');
    
    // Clean up extra whitespace
    cleanedResponse = cleanedResponse.replace(/\s+/g, ' ').trim();
    
    // Remove empty lines
    cleanedResponse = cleanedResponse.replace(/\n\s*\n/g, '\n');
    
    // FINAL AGGRESSIVE MARKDOWN REMOVAL FROM SYSTEM TAGS
    // This is a backup cleanup to catch anything that slipped through
    const finalSystemTagCleanup = (text) => {
        const systemTags = ['thinking', 'start', 'end', 'complete', 'error', 'e', 'analysis', 
                           'process', 'result', 'summary', 'action', 'response'];
        
        for (const tag of systemTags) {
            const pattern = new RegExp(`(<${tag}>)([\\s\\S]*?)(<\\/${tag}>)`, 'gi');
            text = text.replace(pattern, (match, open, content, close) => {
                // Aggressively remove any remaining markdown characters
                let clean = content
                    .replace(/[#*=\-_~`]{1,}/g, '') // Remove all markdown special chars
                    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // Remove any remaining links
                    .replace(/\s{2,}/g, ' ') // Normalize spaces
                    .trim();
                return open + clean + close;
            });
        }
        return text;
    };
    
    cleanedResponse = finalSystemTagCleanup(cleanedResponse);
    
    // Final validation pass
    cleanedResponse = standardizeResponseStructure(cleanedResponse);
    
    return cleanedResponse;
}

// Execute backend actions based on structured data
async function executeBackendActions(structuredData, userContext) {
    if (!structuredData || !structuredData.actions) {
        return { success: true, results: [] };
    }
    
    const results = [];
    
    for (const action of structuredData.actions) {
        try {
            switch (action.type) {
                case 'journal_update':
                    if (action.journalId && action.selectedText && action.newText) {
                        const result = await backendTools.partialUpdateJournal(
                            action.journalId,
                            action.selectedText,
                            action.newText,
                            action.operation || 'replace'
                        );
                        results.push({
                            action: 'journal_update',
                            journalId: action.journalId,
                            success: result.success,
                            result: result
                        });
                    }
                    break;
                    
                case 'bulk_journal_update':
                    if (action.updates && Array.isArray(action.updates)) {
                        const result = await backendTools.bulkUpdateJournals(action.updates);
                        results.push({
                            action: 'bulk_journal_update',
                            count: action.updates.length,
                            success: result.success,
                            result: result
                        });
                    }
                    break;
                    
                case 'journal_analysis':
                    if (action.journalIds && Array.isArray(action.journalIds)) {
                        const result = await backendTools.analyzeJournalPatterns(
                            action.journalIds,
                            action.analysisType || 'mood'
                        );
                        results.push({
                            action: 'journal_analysis',
                            journalIds: action.journalIds,
                            analysisType: action.analysisType,
                            success: result.success,
                            result: result
                        });
                    }
                    break;
                    
                case 'memory_creation':
                    if (action.memoryData) {
                        const result = await backendTools.createMemory(
                            action.memoryData.memoryType,
                            action.memoryData.title,
                            action.memoryData.content,
                            action.memoryData.metadata || {},
                            action.memoryData.tags || []
                        );
                        results.push({
                            action: 'memory_creation',
                            success: result.success,
                            result: result
                        });
                    }
                    break;
                    
                case 'tag_management':
                    if (action.targetType === 'journal' && action.targetId) {
                        let result;
                        if (action.operation === 'add') {
                            result = await backendTools.addTagsToJournal(action.targetId, action.tags);
                        } else if (action.operation === 'remove') {
                            result = await backendTools.removeTagsFromJournal(action.targetId, action.tags);
                        }
                        
                        if (result) {
                            results.push({
                                action: 'tag_management',
                                targetType: action.targetType,
                                targetId: action.targetId,
                                operation: action.operation,
                                tags: action.tags,
                                success: result.success,
                                result: result
                            });
                        }
                    }
                    break;
                    
                default:
                    console.warn(`Unknown action type: ${action.type}`);
            }
        } catch (error) {
            console.error(`Error executing action ${action.type}:`, error);
            results.push({
                action: action.type,
                success: false,
                error: error.message
            });
        }
    }
    
    return {
        success: true,
        results: results,
        executedActions: results.length
    };
}

// Agent workflow execution
async function executeAgentWorkflow(userMessage, res, userContext = null) {
    try {
        let currentMessage = userMessage;
        let workflowComplete = false;
        let iterationCount = 0;
        const maxIterations = 10; // Prevent infinite loops
        
        // Step 1: Start with supervisor agent
        res.write(`data: ${JSON.stringify({ 
            status: 'workflow_started', 
            chunk: '<start>Coordinator analyzing request...</start> ' 
        })}\n\n`);
        
        let supervisorResponse = await runAgent('supervisor', currentMessage, userContext, false);
        let supervisorData;
        
        try {
            // Try to parse supervisor response as JSON
            supervisorData = JSON.parse(supervisorResponse);
        } catch (e) {
            // If not JSON, treat as regular response and complete workflow
            return supervisorResponse;
        }
        
        // Step 2-4: Iterative agent coordination
        while (!workflowComplete && iterationCount < maxIterations) {
            iterationCount++;
            
            res.write(`data: ${JSON.stringify({ 
                status: 'iteration', 
                count: iterationCount,
                chunk: '<start>Coordinator coordinating tasks...</start> ' 
            })}\n\n`);
            
            // Check if supervisor indicates completion
            if (supervisorData.status === 'complete') {
                workflowComplete = true;
                break;
            }
            
            // Step 2: Supervisor selects and tasks an agent
            if (supervisorData.agent && supervisorData.task) {
                const selectedAgent = supervisorData.agent;
                const agentTask = supervisorData.task;
                const agentContext = supervisorData.context || '';
                
                res.write(`data: ${JSON.stringify({ 
                    status: 'agent_selected', 
                    agent: getAgentDisplayName(selectedAgent),
                    chunk: `<start>${getAgentDisplayName(selectedAgent)} processing task...</start> ` 
                })}\n\n`);
                
                // Execute the selected agent
                const agentResponse = await runAgent(selectedAgent, `${agentContext}\n\nTask: ${agentTask}`, userContext);
                
                // Extract user response and action results
                let displayResponse = agentResponse;
                let actionResults = null;
                
                if (typeof agentResponse === 'object' && agentResponse.userResponse) {
                    displayResponse = agentResponse.userResponse;
                    actionResults = agentResponse.actionResults;
                    
                    // Log action results for internal tracking (not shown to user)
                    if (actionResults && actionResults.executedActions > 0) {
                        console.log(`Executed ${actionResults.executedActions} backend actions for ${getAgentDisplayName(selectedAgent)}`);
                    }
                }
                
                // Step 3: Monitor agent evaluates the response
                res.write(`data: ${JSON.stringify({ 
                    status: 'monitoring', 
                    chunk: '<start>Quality Control evaluating response...</start> ' 
                })}\n\n`);
                
                const monitorResponse = await runAgent('monitor', 
                    `Agent: ${selectedAgent}\nTask: ${agentTask}\nResponse: ${displayResponse}\n\nEvaluate this response and provide satisfaction index (1-10). If satisfaction < 7, provide improvement feedback.`,
                    userContext,
                    false // Keep JSON for monitor evaluation
                );
                
                let monitorData;
                let satisfactionScore = 10; // Default to passing
                
                try {
                    monitorData = JSON.parse(monitorResponse);
                    satisfactionScore = monitorData.satisfaction || 10;
                } catch (e) {
                    // If monitor response isn't JSON, try to extract satisfaction score
                    const satisfactionMatch = monitorResponse.match(/satisfaction[:\s]*(\d+)/i);
                    if (satisfactionMatch) {
                        satisfactionScore = parseInt(satisfactionMatch[1]);
                    }
                }
                
                // If monitor satisfaction is too low, retry with the same agent
                if (satisfactionScore < 7) {
                    res.write(`data: ${JSON.stringify({ 
                        status: 'retry_required', 
                        satisfaction: satisfactionScore,
                        chunk: '<start>Response quality insufficient, requesting improvement...</start> ' 
                    })}\n\n`);
                    
                    const improvementFeedback = monitorData?.feedback || 'Please improve the response quality and completeness.';
                    const improvedResponse = await runAgent(selectedAgent, 
                        `${agentContext}\n\nTask: ${agentTask}\n\nPrevious Response: ${displayResponse}\n\nImprovement Needed: ${improvementFeedback}\n\nPlease provide an improved response.`,
                        userContext
                    );
                    
                    // Extract improved response if it's an object
                    let finalImprovedResponse = improvedResponse;
                    if (typeof improvedResponse === 'object' && improvedResponse.userResponse) {
                        finalImprovedResponse = improvedResponse.userResponse;
                        // Execute any additional actions from the improvement
                        if (improvedResponse.actionResults && improvedResponse.actionResults.executedActions > 0) {
                            console.log(`Executed ${improvedResponse.actionResults.executedActions} additional backend actions during improvement`);
                        }
                    }
                    
                    // Send improved response back to supervisor
                    supervisorResponse = await runAgent('supervisor', 
                        `Previous Plan: ${JSON.stringify(supervisorData)}\n\nAgent: ${selectedAgent}\nCompleted Task: ${agentTask}\nFinal Response: ${finalImprovedResponse}\n\nEvaluate mission completion and decide next steps.`,
                        userContext,
                        false // Keep JSON for supervisor coordination
                    );
                } else {
                    // Step 4: Send successful response back to supervisor
                    res.write(`data: ${JSON.stringify({ 
                        status: 'agent_completed', 
                        agent: getAgentDisplayName(selectedAgent),
                        satisfaction: satisfactionScore,
                        chunk: '<complete>Task completed successfully</complete> ' 
                    })}\n\n`);
                    
                    supervisorResponse = await runAgent('supervisor', 
                        `Previous Plan: ${JSON.stringify(supervisorData)}\n\nAgent: ${selectedAgent}\nCompleted Task: ${agentTask}\nResponse: ${displayResponse}\n\nEvaluate mission completion and decide next steps.`,
                        userContext,
                        false // Keep JSON for supervisor coordination
                    );
                }
                
                // Parse supervisor's next decision
                try {
                    supervisorData = JSON.parse(supervisorResponse);
                } catch (e) {
                    // If supervisor response isn't JSON, assume completion
                    workflowComplete = true;
                    break;
                }
            } else {
                // If supervisor doesn't provide proper agent/task, complete workflow
                workflowComplete = true;
            }
        }
        
        // Extract final response
        if (supervisorData && supervisorData.user_response) {
            return typeof supervisorData.user_response === 'string' ? 
                   supervisorData.user_response : 
                   supervisorData.user_response.content || JSON.stringify(supervisorData.user_response);
        }
        
        return supervisorResponse;
        
    } catch (error) {
        console.error("Error in agent workflow:", error);
        res.write(`data: ${JSON.stringify({ 
            status: 'error', 
            chunk: '<error>Workflow error occurred, falling back to direct response</error> ' 
        })}\n\n`);
        
        // Fallback to direct LLM response
        return await directLLMResponse(userMessage);
    }
}

// Helper function to run individual agents with performance optimizations
async function runAgent(agentName, message, userContext = null, cleanForBackend = true) {
    const AGENT_TIMEOUT = 8000; // 8 seconds max per agent
    const MAX_RETRIES = 2;
    
    try {
        // Initialize backend tools if user context is provided  
        if (userContext && !backendTools) {
            backendTools = new BackendTools();
            if (userContext.userId && userContext.authToken) {
                backendTools.setAuth(userContext.userId, userContext.authToken);
            }
        }
        
        // Ensure backendTools is always available for tool execution
        if (!backendTools) {
            backendTools = new BackendTools();
            console.log("⚠️ Creating backendTools without authentication context");
        }
        
        // Load agent-specific prompts (next-generation optimization)
        const nextGenPrompts = {
            'supervisor': 'supervisor_nextgen.md',
            'tags': 'tags_nextgen.md', 
            'emotion': 'emotion_nextgen.md',
            'memory': 'memory_nextgen.md'
        };
        
        const worldClassPrompts = {
            'supervisor': 'supervisor_worldclass.md',
            'tags': 'tags_worldclass.md', 
            'emotion': 'emotion_worldclass.md',
            'memory': 'memory_worldclass.md'
        };
        
        const promptFileName = nextGenPrompts[agentName] || worldClassPrompts[agentName] || `${agentName}.md`;
        const agentPromptPath = join(__dirname, "..", "prompts", promptFileName);
        let agentPrompt;
        
        try {
            agentPrompt = await readFile(agentPromptPath, "utf-8");
        } catch (e) {
            // Fallback to original prompt if world-class version doesn't exist
            const fallbackPromptPath = join(__dirname, "..", "prompts", `${agentName}.md`);
            try {
                agentPrompt = await readFile(fallbackPromptPath, "utf-8");
                console.log(`🔄 Using fallback prompt for ${agentName}: ${fallbackPromptPath}`);
            } catch (fallbackError) {
                console.error(`⚠️ No prompt file found for ${agentName}, using generic prompt`);
                agentPrompt = `You are a specialized ${getAgentDisplayName(agentName)} processor. Handle the following request according to your role.`;
            }
        }

        // Add tool information to agent prompt (agent-specific tools)
        let enhancedPrompt = agentPrompt;
        
        // Add universal language compliance instruction
        enhancedPrompt += `\n\n## CRITICAL LANGUAGE REQUIREMENT\n`;
        enhancedPrompt += `**ALL low-level system output tags (<thinking>, <start>, <complete>, <e>, etc.) MUST ALWAYS be in English, never translated, regardless of user's language.**\n`;
        enhancedPrompt += `**User-facing content can be in the user's language, but system tags must remain English-only for technical compatibility.**\n\n`;
        
        if (backendTools) {
            const toolDescriptions = backendTools.getToolDescriptions();
            const availableTools = backendTools.getAvailableTools();
            
            enhancedPrompt += `\n\n## Available Tools for ${agentName}:\n`;
            
            // Agent-specific tool assignments
            if (agentName === 'tags') {
                enhancedPrompt += `**Tags Management Tools (EXECUTE THESE IMMEDIATELY):**\n`;
                enhancedPrompt += `- add_tags: ${toolDescriptions.add_tags}\n`;
                enhancedPrompt += `- remove_tags: ${toolDescriptions.remove_tags}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n\n`;
                enhancedPrompt += `**CRITICAL FOR TAGS AGENT: DO NOT SUGGEST TAGS - ADD THEM DIRECTLY!**\n`;
                enhancedPrompt += `1. When given journal content, immediately analyze and add relevant tags using add_tags tool\n`;
                enhancedPrompt += `2. When given a journal ID, fetch it with get_journal then add appropriate tags\n`;
                enhancedPrompt += `3. Always execute add_tags tool - never just suggest what tags should be added\n`;
                enhancedPrompt += `4. Format response: "Added tags: #python #machine-learning #tensorflow" (no quotes or backticks)\n`;
                enhancedPrompt += `5. Keep your response under 50 words confirming the action taken\n\n`;
            } else if (agentName === 'retrieval') {
                enhancedPrompt += `**Memory & Retrieval Tools (EXECUTE THESE ACTIVELY):**\n`;
                enhancedPrompt += `- search_memories: ${toolDescriptions.search_memories}\n`;
                enhancedPrompt += `- get_memories_by_type: ${toolDescriptions.get_memories_by_type}\n`;
                enhancedPrompt += `- get_user_memories: ${toolDescriptions.get_user_memories}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- get_journal_history: ${toolDescriptions.get_journal_history}\n`;
                enhancedPrompt += `- get_multiple_journals: ${toolDescriptions.get_multiple_journals}\n`;
                enhancedPrompt += `- search_chat_history: ${toolDescriptions.search_chat_history}\n`;
                enhancedPrompt += `- get_chat_history: ${toolDescriptions.get_chat_history}\n\n`;
                enhancedPrompt += `**CRITICAL FOR RETRIEVAL AGENT: ACTIVELY SEARCH - DON'T ASSUME!**\n`;
                enhancedPrompt += `1. When user asks about information, immediately search all relevant databases\n`;
                enhancedPrompt += `2. Use search_memories to find RAG information, search_journals for journal content\n`;
                enhancedPrompt += `3. Always execute search tools to provide specific, accurate results from actual data\n`;
                enhancedPrompt += `4. Report exactly what you found in the databases, including tags and specific content\n`;
                enhancedPrompt += `5. Keep your response under 50 words with concrete findings from the search\n\n`;
            } else if (agentName === 'memory') {
                enhancedPrompt += `**Memory Creation Tools (EXECUTE IMMEDIATELY):**\n`;
                enhancedPrompt += `- create_memory: ${toolDescriptions.create_memory}\n`;
                enhancedPrompt += `- update_memory: ${toolDescriptions.update_memory}\n`;
                enhancedPrompt += `- add_memory_tags: ${toolDescriptions.add_memory_tags}\n`;
                enhancedPrompt += `- search_memories: ${toolDescriptions.search_memories}\n`;
                enhancedPrompt += `- get_user_memories: ${toolDescriptions.get_user_memories}\n`;
                enhancedPrompt += `- get_memories_by_type: ${toolDescriptions.get_memories_by_type}\n`;
                enhancedPrompt += `- get_memory_stats: ${toolDescriptions.get_memory_stats}\n`;
                enhancedPrompt += `- get_journal_history: ${toolDescriptions.get_journal_history}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n\n`;
                enhancedPrompt += `**Memory Types: user_preferences, behavioral_patterns, emotional_patterns, topics_of_interest, goals_and_aspirations, personal_insights, conversation_context**\n`;
                enhancedPrompt += `**CRITICAL FOR MEMORY AGENT: CREATE MEMORIES IMMEDIATELY!**\n`;
                enhancedPrompt += `1. When you identify important information, immediately create a memory using create_memory tool\n`;
                enhancedPrompt += `2. Don't ask permission - execute the tool call directly\n`;
                enhancedPrompt += `3. Choose appropriate memoryType and add relevant tags\n`;
                enhancedPrompt += `4. Keep your response under 50 words confirming what memory was created\n\n`;
            } else if (agentName === 'supervisor') {
                enhancedPrompt += `**Coordination Tools (EXECUTE AS NEEDED):**\n`;
                enhancedPrompt += `- create_journal: ${toolDescriptions.create_journal}\n`;
                enhancedPrompt += `- create_memory: ${toolDescriptions.create_memory}\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- search_memories: ${toolDescriptions.search_memories}\n\n`;
                enhancedPrompt += `**CRITICAL FOR SUPERVISOR: COORDINATE AND EXECUTE!**\n`;
                enhancedPrompt += `1. When users request content creation, immediately use create_journal or create_memory tools\n`;
                enhancedPrompt += `2. Coordinate other agents' actions by providing clear, actionable instructions\n`;
                enhancedPrompt += `3. Keep responses under 50 words, focused on completed actions\n\n`;
            } else if (agentName === 'enhancement') {
                enhancedPrompt += `**Content Enhancement Tools (EXECUTE WHEN ENHANCING):**\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- update_journal: ${toolDescriptions.update_journal}\n`;
                enhancedPrompt += `- get_journal_versions: ${toolDescriptions.get_journal_versions}\n`;
                enhancedPrompt += `- partial_update_journal: ${toolDescriptions.partial_update_journal}\n\n`;
                enhancedPrompt += `**CRITICAL FOR ENHANCEMENT AGENT: ENHANCE AND UPDATE!**\n`;
                enhancedPrompt += `1. When enhancing content, retrieve original with get_journal, enhance it, then update with update_journal\n`;
                enhancedPrompt += `2. Use partial_update_journal for specific text improvements\n`;
                enhancedPrompt += `3. Keep responses under 50 words confirming enhancement actions taken\n\n`;
            } else if (agentName === 'emotion') {
                enhancedPrompt += `**Emotional Analysis Tools (USE FOR CONTEXT):**\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- get_journal_history: ${toolDescriptions.get_journal_history}\n`;
                enhancedPrompt += `- create_memory: ${toolDescriptions.create_memory}\n\n`;
                enhancedPrompt += `**CRITICAL FOR EMOTION AGENT: ANALYZE WITH CONTEXT!**\n`;
                enhancedPrompt += `1. When analyzing emotions, search relevant journal entries for emotional patterns\n`;
                enhancedPrompt += `2. Create emotional_patterns memories for significant insights\n`;
                enhancedPrompt += `3. Keep responses under 50 words with empathetic analysis\n\n`;
            } else if (agentName === 'summarization') {
                enhancedPrompt += `**Summarization Tools (ACCESS DATA TO SUMMARIZE):**\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- get_multiple_journals: ${toolDescriptions.get_multiple_journals}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- get_chat_history: ${toolDescriptions.get_chat_history}\n\n`;
                enhancedPrompt += `**CRITICAL FOR SUMMARIZATION AGENT: GATHER THEN SUMMARIZE!**\n`;
                enhancedPrompt += `1. When summarizing, first gather all relevant content using appropriate tools\n`;
                enhancedPrompt += `2. Use get_multiple_journals for bulk summarization tasks\n`;
                enhancedPrompt += `3. Keep responses under 50 words with concise summaries\n\n`;
            } else if (agentName === 'report') {
                enhancedPrompt += `**Report Generation Tools (ACCESS DATA FOR REPORTS):**\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- analyze_journal_patterns: ${toolDescriptions.analyze_journal_patterns}\n`;
                enhancedPrompt += `- get_memory_stats: ${toolDescriptions.get_memory_stats}\n`;
                enhancedPrompt += `- search_memories: ${toolDescriptions.search_memories}\n\n`;
                enhancedPrompt += `**CRITICAL FOR REPORT AGENT: GATHER DATA FOR COMPREHENSIVE REPORTS!**\n`;
                enhancedPrompt += `1. When generating reports, use analyze_journal_patterns for insights\n`;
                enhancedPrompt += `2. Use get_memory_stats for memory-based reports\n`;
                enhancedPrompt += `3. Keep responses under 50 words with structured findings\n\n`;
            } else if (agentName === 'monitor') {
                enhancedPrompt += `**Quality Monitoring Tools (READ-ONLY ACCESS):**\n`;
                enhancedPrompt += `- get_journal: ${toolDescriptions.get_journal}\n`;
                enhancedPrompt += `- search_journals: ${toolDescriptions.search_journals}\n`;
                enhancedPrompt += `- get_memory_stats: ${toolDescriptions.get_memory_stats}\n\n`;
                enhancedPrompt += `**CRITICAL FOR MONITOR AGENT: ASSESS QUALITY WITH DATA!**\n`;
                enhancedPrompt += `1. When monitoring quality, verify against actual data using read-only tools\n`;
                enhancedPrompt += `2. Check consistency and accuracy of other agents' outputs\n`;
                enhancedPrompt += `3. Keep responses under 50 words with quality assessments\n\n`;
            } else {
                // General tools for other agents
                enhancedPrompt += `**General Tools (EXECUTE WHEN NEEDED):**\n`;
                enhancedPrompt += `- get_journal: Get specific journal\n`;
                enhancedPrompt += `- search_journals: Search journal content\n`;
                enhancedPrompt += `- get_chat_history: Get conversation history\n`;
                enhancedPrompt += `- create_memory: Create memory entries\n\n`;
                enhancedPrompt += `**IMPORTANT: Use these tools when you need to access or create content. Keep responses under 50 words.**\n`;
            }
            
            enhancedPrompt += `**Tool Usage Format (REQUIRED)**: \`\`\`json\n{"tool_call": {"tool": "tool_name", "params": {...}}}\`\`\`\n\n`;
            enhancedPrompt += `**UNIVERSAL RESPONSE REQUIREMENTS:**\n`;
            enhancedPrompt += `1. LANGUAGE COMPLIANCE: System tags (<thinking>, <start>, <complete>, <e>) MUST be English-only, NEVER translated\n`;
            enhancedPrompt += `2. Execute tools immediately when needed - don't ask permission\n`;
            enhancedPrompt += `3. Keep ALL responses concise: maximum 50 words\n`;
            enhancedPrompt += `4. Focus on actions taken, not suggestions or possibilities\n`;
            enhancedPrompt += `5. Report concrete results from tool execution\n`;
            enhancedPrompt += `6. Use active voice: "Added tags: #python #machine-learning" not "You could add tags"\n`;
            enhancedPrompt += `7. When mentioning tags, format as: #tagname NOT 'tagname' or \`tagname\`\n`;
            enhancedPrompt += `8. Example: "Added tags: #python #machine-learning #tensorflow" (no quotes or backticks)\n\n`;
        }
        
        // Implement retry mechanism with timeout and optimization
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                const responsePromise = client.chat.completions.create({
                    model: process.env.LLM || "kimi-k2-0711-preview",
                    messages: [
                        {
                            role: "system",
                            content: enhancedPrompt
                        },
                        {
                            role: "user",
                            content: message
                        }
                    ],
                    temperature: 0.6, // Slightly lower for consistency
                    max_tokens: 150, // Reduced from 500 to enforce concise responses
                });

                const timeoutPromise = new Promise((_, reject) => {
                    setTimeout(() => reject(new Error(`${getAgentDisplayName(agentName)} timeout after ${AGENT_TIMEOUT}ms`)), AGENT_TIMEOUT);
                });

                const response = await Promise.race([responsePromise, timeoutPromise]);
                let agentResponse = response.choices[0].message.content;
                
                // Quick tool execution (with timeout)
                if (backendTools && agentResponse.includes('"tool_call"')) {
                    try {
                        console.log(`🔧 Detected tool call in ${agentName} response`);
                        
                        // Enhanced tool call pattern matching - more flexible
                        const patterns = [
                            /```json\s*(\{[\s\S]*?"tool_call"[\s\S]*?\})\s*```/,  // ```json {} ```
                            /json\s*(\{[\s\S]*?"tool_call"[\s\S]*?\})/,           // json {}
                            /(\{[\s\S]*?"tool_call"[\s\S]*?\})/,                  // just {}
                            /```\s*(\{[\s\S]*?"tool_call"[\s\S]*?\})\s*```/       // ``` {} ```
                        ];
                        
                        let toolCallData = null;
                        
                        for (const pattern of patterns) {
                            const match = agentResponse.match(pattern);
                            if (match) {
                                try {
                                    toolCallData = JSON.parse(match[1]);
                                    if (toolCallData.tool_call) {
                                        console.log(`🎯 Found tool call with pattern: ${pattern.source}`);
                                        break;
                                    }
                                } catch (parseError) {
                                    console.warn(`⚠️ Failed to parse tool call with pattern ${pattern.source}:`, parseError.message);
                                    continue;
                                }
                            }
                        }
                        
                        if (toolCallData && toolCallData.tool_call) {
                            console.log(`🛠️ Executing tool: ${toolCallData.tool_call.tool}`);
                            console.log(`📋 Tool params:`, toolCallData.tool_call.params);
                            
                            // Execute tool with timeout
                            const toolPromise = backendTools.executeTool(
                                toolCallData.tool_call.tool, 
                                toolCallData.tool_call.params
                            );
                            const toolTimeoutPromise = new Promise((_, reject) => {
                                setTimeout(() => reject(new Error('Tool timeout')), 5000);
                            });
                            
                            const toolResult = await Promise.race([toolPromise, toolTimeoutPromise]);
                            console.log(`✅ Tool execution result:`, toolResult);
                            
                            // Quick follow-up response
                            const followUpPromise = client.chat.completions.create({
                                model: process.env.LLM || "kimi-k2-0711-preview",
                                messages: [
                                    {
                                        role: "system",
                                        content: "Provide a brief response based on the tool result. Maximum 50 words. Focus on what was accomplished. IMPORTANT: All system tags (<thinking>, <start>, <complete>, <e>) must be in English only."
                                    },
                                    {
                                        role: "user",
                                        content: `Tool result: ${JSON.stringify(toolResult)}\n\nBrief response confirming action taken (max 50 words):`
                                    }
                                ],
                                temperature: 0.6,
                                max_tokens: 100, // Reduced from 200 for conciseness
                            });
                            
                            const followUpTimeoutPromise = new Promise((_, reject) => {
                                setTimeout(() => reject(new Error('Follow-up timeout')), 5000);
                            });
                            
                            const followUpResponse = await Promise.race([followUpPromise, followUpTimeoutPromise]);
                            agentResponse = followUpResponse.choices[0].message.content;
                        }
                    } catch (toolError) {
                        console.error(`Tool execution error for ${getAgentDisplayName(agentName)}:`, toolError);
                        // Continue with original response
                    }
                }
                
                // Process structured response for backend actions
                const processedResponse = processStructuredResponse(agentResponse);
                
                // Execute backend actions if structured data exists
                if (processedResponse.hasStructuredData && userContext) {
                    try {
                        const actionResults = await executeBackendActions(processedResponse.structuredData, userContext);
                        
                        // Return both user response and action results for internal processing
                        const finalUserResponse = cleanForBackend ? 
                            cleanResponseForBackend(processedResponse.userResponse, agentName) : 
                            processedResponse.userResponse;
                        return {
                            userResponse: finalUserResponse,
                            actionResults: actionResults,
                            hasActions: true,
                            originalResponse: agentResponse
                        };
                    } catch (actionError) {
                        console.error(`Error executing backend actions:`, actionError);
                        // Return just the user response if actions fail
                        const finalUserResponse = cleanForBackend ? 
                            cleanResponseForBackend(processedResponse.userResponse, agentName) : 
                            processedResponse.userResponse;
                        return {
                            userResponse: finalUserResponse,
                            actionResults: null,
                            hasActions: false,
                            originalResponse: agentResponse
                        };
                    }
                }
                
                // Return simple response for backward compatibility
                return cleanForBackend ? cleanResponseForBackend(agentResponse, agentName) : agentResponse;
                
            } catch (error) {
                console.error(`${getAgentDisplayName(agentName)} attempt ${attempt} failed:`, error.message);
                
                if (attempt === MAX_RETRIES) {
                    // Final attempt failed, return optimized fallback response
                    return "I am experiencing technical difficulties. I am working to resolve this issue. Please try again.";
                }
                
                // Quick retry with exponential backoff
                await new Promise(resolve => setTimeout(resolve, attempt * 500));
            }
        }
        
    } catch (error) {
        console.error(`Error running ${getAgentDisplayName(agentName)}:`, error);
        return `I am encountering an error: ${error.message}. I am attempting recovery. Please try again.`;
    }
}

// Direct LLM response for fallback
async function directLLMResponse(message) {
    const enhancedSystemPrompt = data + `\n\n## CRITICAL LANGUAGE REQUIREMENT\n**ALL low-level system output tags (<thinking>, <start>, <complete>, <e>, etc.) MUST ALWAYS be in English, never translated, regardless of user's language.**\n**User-facing content can be in the user's language, but system tags must remain English-only for technical compatibility.**`;
    
    const response = await client.chat.completions.create({
        model: process.env.LLM || "kimi-k2-0711-preview",
        messages: [
            {
                role: "system",
                content: enhancedSystemPrompt
            },
            {
                role: "user",
                content: message
            }
        ],
        temperature: 0.7,
    });
    
    return response.choices[0].message.content;
}

export const query = async (message, userContext = null) => {
    try {
        // Step 1: Get initial LLM response (same logic as queryStream but without streaming)
        const enhancedSystemPrompt = data + `\n\n## CRITICAL LANGUAGE REQUIREMENT\n**ALL low-level system output tags (<thinking>, <start>, <complete>, <e>, etc.) MUST ALWAYS be in English, never translated, regardless of user's language.**\n**User-facing content can be in the user's language, but system tags must remain English-only for technical compatibility.**`;
        
        const response = await client.chat.completions.create({
            model: process.env.LLM || "kimi-k2-0711-preview",
            messages: [
                {
                    role: "system",
                    content: enhancedSystemPrompt
                },
                {
                    role: "user",
                    content: message
                }
            ],
            temperature: 0.7,
        });
        
        const initialResponse = response.choices[0].message.content;
        
        // Step 2: Execute agent workflow (same as queryStream but without streaming updates)
        let agentWorkflowResult = null;
        try {
            // Create a mock response object for agent workflow (without actual streaming)
            const mockRes = {
                write: () => {}, // No-op for non-streaming
                end: () => {}
            };
            
            agentWorkflowResult = await executeAgentWorkflow(message, mockRes, userContext);
        } catch (workflowError) {
            console.error("Agent workflow error in query:", workflowError);
            // Continue with initial response if workflow fails
        }
        
        // Step 3: Combine responses
        const finalResponse = {
            output_text: initialResponse,
            agent_workflow_result: agentWorkflowResult,
            combined_response: agentWorkflowResult || initialResponse
        };
        
        return finalResponse;
    } catch (error) {
        console.error("Error in query function:", error);
        throw error;
    }
};

export const queryStream = async (message, res, userContext = null) => {
    try {
        let fullText = "";
        
        // First, provide the initial response via streaming
        res.write(`data: ${JSON.stringify({ 
            status: 'initial_response_start', 
            chunk: '<start>Generating initial response...</start> \n\n' 
        })}\n\n`);
        
        const enhancedSystemPrompt = data + `\n\n## CRITICAL LANGUAGE REQUIREMENT\n**ALL low-level system output tags (<thinking>, <start>, <complete>, <e>, etc.) MUST ALWAYS be in English, never translated, regardless of user's language.**\n**User-facing content can be in the user's language, but system tags must remain English-only for technical compatibility.**`;
        
        const stream = await client.chat.completions.create({
            model: process.env.LLM || "kimi-k2-0711-preview",
            messages: [
                {
                    role: "system",
                    content: enhancedSystemPrompt
                },
                {
                    role: "user",
                    content: message
                }
            ],
            temperature: 0.7,
            stream: true
        });

        for await (const chunk of stream) {
            const contentChunk = chunk.choices[0]?.delta?.content || '';
            fullText += contentChunk;
            res.write(`data: ${JSON.stringify({ chunk: contentChunk })}\n\n`);
        }

        // Signal completion of initial response
        res.write(`data: ${JSON.stringify({ 
            status: 'initial_response_complete',
            chunk: '<complete>Initial response completed</complete> \n<start>Starting agent workflow...</start> ' 
        })}\n\n`);

        // After initial response is complete, run the agent workflow
        try {
            const agentWorkflowResult = await executeAgentWorkflow(message, res, userContext);
            
            // Send the enhanced response from agent workflow
            res.write(`data: ${JSON.stringify({ 
                status: 'workflow_complete',
                enhanced_response: agentWorkflowResult,
                chunk: '<complete>Agent workflow completed successfully</complete> ' 
            })}\n\n`);
            
            // Return the original response for now, enhanced response is sent via stream
            return fullText;
            
        } catch (workflowError) {
            console.error("Agent workflow error:", workflowError);
            res.write(`data: ${JSON.stringify({ 
                status: 'workflow_error',
                error: workflowError.message,
                chunk: '<error>Agent workflow encountered an error, using initial response</error> ' 
            })}\n\n`);
            
            return fullText;
        }

    } catch (error) {
        console.error("Error in queryStream function:", error);
        res.write(`event: error\ndata: ${JSON.stringify({ chunk: error.message })}\n\n`);
        return "An error occurred while processing your request due to API rate limit. Please try again in 1 minute.";
    }
};

// Export BackendTools for external use
export { BackendTools, getAgentDisplayName, processStructuredResponse, cleanResponseForBackend, standardizeResponseStructure, validateAndCleanResponse };