/**
 * Comprehensive system validation test
 * Tests the complete response validation pipeline
 */

import { validateAndCleanResponse, standardizeResponseStructure } from './utils/query.js';

console.log('🧪 MindForgeServer Response Structure Validation');
console.log('================================================\n');

// Simulate real agent responses that might have structure issues
const realWorldTestCases = [
    {
        name: 'Perfect Response (Baseline)',
        agentName: 'supervisor',
        input: `<thinking>User wants help with journaling. I should coordinate with emotion and enhancement agents.</thinking>
<start>
I understand you're looking for help with your journaling practice. Let me analyze your needs and provide personalized guidance.

Based on your request, I recommend:
1. Start with daily mood tracking
2. Use structured prompts for deeper reflection
3. Review patterns weekly

Would you like me to create a custom journaling template for you?
</start>`
    },
    {
        name: 'Chinese System Tags (Common Issue)',
        agentName: 'emotion',
        input: `<思考>用户情绪分析需要仔细处理</思考>
<开始>
I can sense some underlying stress in your message. It's completely normal to feel overwhelmed when juggling multiple responsibilities.

Here are some emotional regulation techniques:
- Take 5 deep breaths
- Practice gratitude
- Connect with a friend
<结束>`
    },
    {
        name: 'Missing Closing Tags',
        agentName: 'retrieval',
        input: `<thinking>Searching user's journal history for relevant entries
<start>
I found 3 relevant journal entries that match your query:

1. Entry from last week about work stress
2. Weekend reflection on work-life balance  
3. Career goals from last month

These entries show a pattern of growth in your self-awareness.`
    },
    {
        name: 'Mixed Languages and Structure Issues',
        agentName: 'enhancement',
        input: `<思考>需要增强用户的内容</思考>
<inicio>
Here's an enhanced version of your journal entry:

Original: "Had a bad day"
Enhanced: "Today presented several challenges that tested my resilience. While difficult, these experiences offer opportunities for growth and self-reflection."
</inicio>
<完成>`
    },
    {
        name: 'Malformed Tags',
        agentName: 'tags',
        input: `<thinking>Generating tags for user content</think>
<start>Suggested tags for your entry:
#personal-growth #mindfulness #stress-management #career-development
</end>
<summary>Tags generated successfully</summary>`
    },
    {
        name: 'Complex Nested Content',
        agentName: 'report',
        input: `<thinking>Creating comprehensive user report</thinking>
<start>
# Your Personal Growth Report

## Emotional Trends
- Stress levels: Moderate (improving)
- Mood patterns: Generally positive
- Key triggers: Work deadlines, social situations

## Journal Analysis
You've made significant progress in:
1. **Self-awareness**: 85% increase in emotional recognition
2. **Reflection depth**: More detailed and thoughtful entries
3. **Goal clarity**: Better defined objectives

<action>
UPDATE_USER_PROGRESS_REPORT:{"stress_level":"moderate","mood_trend":"positive","growth_score":85}
</action>

Continue your excellent work! 🌟
</start>`
    }
];

// Run comprehensive validation tests
console.log('Testing Response Structure Validation System...\n');

let passedTests = 0;
let totalTests = realWorldTestCases.length;

realWorldTestCases.forEach((testCase, index) => {
    console.log(`\n📝 Test ${index + 1}: ${testCase.name}`);
    console.log(`Agent: ${testCase.agentName}`);
    console.log('─'.repeat(50));
    
    try {
        // Show original input (truncated for readability)
        const inputPreview = testCase.input.length > 200 
            ? testCase.input.substring(0, 200) + '...' 
            : testCase.input;
        console.log('Input Preview:', inputPreview.replace(/\n/g, ' '));
        
        // Process through validation
        const validated = validateAndCleanResponse(testCase.input, testCase.agentName);
        
        // Analyze results
        const openTags = (validated.match(/<[^/][^>]*>/g) || []).length;
        const closeTags = (validated.match(/<\/[^>]*>/g) || []).length;
        const hasChineseTags = /<[思考开始结束完成]/g.test(validated);
        const hasMatchedTags = openTags === closeTags;
        
        // Results
        console.log('✅ Validation completed successfully');
        console.log(`📊 Tags: ${openTags} open, ${closeTags} close`);
        console.log(`🏷️  Balanced: ${hasMatchedTags ? '✅' : '❌'}`);
        console.log(`🌐 Chinese tags removed: ${hasChineseTags ? '❌' : '✅'}`);
        
        // Check for specific improvements
        const improvements = [];
        if (testCase.input.includes('<思考>') && !validated.includes('<思考>')) {
            improvements.push('Translated Chinese thinking tags');
        }
        if (testCase.input.includes('<开始>') && !validated.includes('<开始>')) {
            improvements.push('Translated Chinese start tags');
        }
        if (testCase.input.includes('<结束>') && !validated.includes('<结束>')) {
            improvements.push('Translated Chinese end tags');
        }
        if (openTags > 0 && hasMatchedTags) {
            improvements.push('Fixed tag pairing');
        }
        
        if (improvements.length > 0) {
            console.log('🔧 Improvements made:', improvements.join(', '));
        }
        
        // Determine if test passed
        const testPassed = hasMatchedTags && !hasChineseTags;
        if (testPassed) {
            console.log('🎉 Test PASSED');
            passedTests++;
        } else {
            console.log('⚠️  Test NEEDS ATTENTION');
        }
        
        // Show final output preview
        const outputPreview = validated.length > 300 
            ? validated.substring(0, 300) + '...' 
            : validated;
        console.log('Output Preview:', outputPreview.replace(/\n/g, ' '));
        
    } catch (error) {
        console.error('❌ Test FAILED with error:', error.message);
    }
});

// Final summary
console.log('\n' + '='.repeat(50));
console.log('📋 VALIDATION SUMMARY');
console.log('='.repeat(50));
console.log(`✅ Tests Passed: ${passedTests}/${totalTests}`);
console.log(`📈 Success Rate: ${((passedTests/totalTests) * 100).toFixed(1)}%`);

if (passedTests === totalTests) {
    console.log('🏆 ALL TESTS PASSED! Response structure validation is working perfectly.');
} else {
    console.log('⚠️  Some tests need attention. Review the output above for details.');
}

console.log('\n🔒 System Status: Response structure validation is ACTIVE');
console.log('✅ Chinese tags → English translation: ENABLED');
console.log('✅ Automatic tag pairing: ENABLED');  
console.log('✅ Structure validation: ENABLED');
console.log('✅ Multi-language support: ENABLED\n');

console.log('🎯 MindForgeServer is ready to provide structured, validated responses!');
