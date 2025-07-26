/**
 * Test file for response structure validation
 * This file tests the standardizeResponseStructure and validateAndCleanResponse functions
 */

import { standardizeResponseStructure, validateAndCleanResponse } from './utils/query.js';

console.log('Testing Response Structure Validation...\n');

// Test cases with various tag structure issues
const testCases = [
    {
        name: 'Valid structure',
        input: '<thinking>This is correct</thinking><start>Begin response</start>User message<end>End response</end>',
        expected: 'should remain unchanged'
    },
    {
        name: 'Mismatched tags',
        input: '<thinking>Content</think><start>Begin response</end>',
        expected: 'should fix mismatched tags'
    },
    {
        name: 'Unclosed tags',
        input: '<thinking>Content<start>Begin response</start>',
        expected: 'should close unclosed tags'
    },
    {
        name: 'Wrong order tags',
        input: '</thinking><thinking>Content</thinking><start>Begin response</start>',
        expected: 'should fix tag order'
    },
    {
        name: 'Chinese tags (should translate)',
        input: '<思考>这是中文</思考><开始>用户消息</开始>',
        expected: 'should translate to English'
    },
    {
        name: 'Mixed language tags',
        input: '<thinking>English content</thinking><开始>Mixed content</开始>',
        expected: 'should standardize to English'
    },
    {
        name: 'Extra closing tags',
        input: '<thinking>Content</thinking></thinking><start>Begin</start>',
        expected: 'should remove extra closing tags'
    },
    {
        name: 'Nested tags',
        input: '<thinking><start>Nested content</start></thinking>',
        expected: 'should handle nested tags'
    }
];

// Run tests
testCases.forEach((testCase, index) => {
    console.log(`\n--- Test ${index + 1}: ${testCase.name} ---`);
    console.log('Input:', testCase.input);
    
    try {
        const standardized = standardizeResponseStructure(testCase.input);
        console.log('Standardized:', standardized);
        
        const validated = validateAndCleanResponse(testCase.input, 'test-agent');
        console.log('Validated:', validated);
        
        console.log('Expected:', testCase.expected);
        
        // Check if the output looks reasonable
        const hasMatchingTags = (str) => {
            const openTags = (str.match(/<[^/][^>]*>/g) || []).length;
            const closeTags = (str.match(/<\/[^>]*>/g) || []).length;
            return openTags === closeTags;
        };
        
        if (hasMatchingTags(validated)) {
            console.log('✅ Tags appear to be balanced');
        } else {
            console.log('❌ Tags appear unbalanced');
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
});

// Test with real agent response examples
console.log('\n\n=== Real-world Examples ===\n');

const realExamples = [
    {
        name: 'Typical agent response',
        input: `<thinking>用户问了一个关于JavaScript的问题</thinking>
<start>
Here's how to use JavaScript arrays:

1. Create an array: let arr = [1, 2, 3];
2. Add elements: arr.push(4);
3. Access elements: console.log(arr[0]);
</start>`
    },
    {
        name: 'Response with missing end tag',
        input: `<thinking>This is my analysis</thinking>
<start>
This is the user response content.
It has multiple lines and detailed information.`
    },
    {
        name: 'Response with Chinese system tags',
        input: `<思考>用户想要了解编程</思考>
<开始>
Programming is the process of creating instructions for computers.
<结束>`
    }
];

realExamples.forEach((example, index) => {
    console.log(`\n--- Real Example ${index + 1}: ${example.name} ---`);
    console.log('Original:');
    console.log(example.input);
    console.log('\nAfter validation:');
    
    try {
        const result = validateAndCleanResponse(example.input, 'test-agent');
        console.log(result);
        
        // Count tags
        const openTags = (result.match(/<[^/][^>]*>/g) || []).length;
        const closeTags = (result.match(/<\/[^>]*>/g) || []).length;
        console.log(`Tag count: ${openTags} open, ${closeTags} close`);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
});

console.log('\n✅ Response structure validation tests completed!');
