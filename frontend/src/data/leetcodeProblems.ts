export type Difficulty = "Easy" | "Medium" | "Hard";
export type EditorLanguage = "javascript" | "python" | "typescript" | "java" | "cpp";

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemTestCase {
  args: unknown[];
  expected: unknown;
}

export interface CodingProblem {
  id: number;
  slug: string;
  kind?: "coding" | "case";
  title: string;
  difficulty: Difficulty;
  topics: string[];
  acceptance: string;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  editorial: {
    approach: string;
    timeComplexity: string;
    spaceComplexity: string;
  };
  functionName: string;
  paramNames: string[];
  unordered?: boolean;
  starterCode: Record<EditorLanguage, string>;
  sampleTestCases: ProblemTestCase[];
  hiddenTestCases: ProblemTestCase[];
}

export const LANGUAGE_LABELS: Record<EditorLanguage, string> = {
  javascript: "JavaScript",
  python: "Python 3",
  typescript: "TypeScript",
  java: "Java",
  cpp: "C++",
};

export const LEETCODE_PROBLEMS: CodingProblem[] = [
  {
    id: 1,
    slug: "two-sum",
    title: "1. Two Sum",
    difficulty: "Easy",
    topics: ["Array", "Hash Table"],
    acceptance: "54.2%",
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.",
    examples: [
      {
        input: "nums = [2,7,11,15], target = 9",
        output: "[0,1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: "nums = [3,2,4], target = 6",
        output: "[1,2]",
      },
      {
        input: "nums = [3,3], target = 6",
        output: "[0,1]",
      },
    ],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists.",
    ],
    hints: [
      "A brute force approach checks every pair in O(n^2) time. Can you use a hash map to look up complements faster?",
      "For each element x, check if (target - x) already exists in your map of previously seen values.",
    ],
    editorial: {
      approach:
        "Maintain a hash map mapping each visited number to its index. At index i, compute complement = target - nums[i]. If complement exists in the map, return [seen[complement], i]; otherwise store seen[nums[i]] = i.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
    },
    functionName: "twoSum",
    paramNames: ["nums", "target"],
    unordered: true,
    starterCode: {
      javascript: `/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement), i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n`,
      python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            complement = target - num\n            if complement in seen:\n                return [seen[complement], i]\n            seen[num] = i\n        return []\n`,
      typescript: `function twoSum(nums: number[], target: number): number[] {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement)!, i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n`,
      java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int complement = target - nums[i];\n            if (seen.containsKey(complement)) {\n                return new int[] { seen.get(complement), i };\n            }\n            seen.put(nums[i], i);\n        }\n        return new int[] {};\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> seen;\n        for (int i = 0; i < (int)nums.size(); ++i) {\n            int complement = target - nums[i];\n            if (seen.count(complement)) return {seen[complement], i};\n            seen[nums[i]] = i;\n        }\n        return {};\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
    ],
    hiddenTestCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
      { args: [[0, 4, 3, 0], 0], expected: [0, 3] },
    ],
  },
  {
    id: 20,
    slug: "valid-parentheses",
    title: "20. Valid Parentheses",
    difficulty: "Easy",
    topics: ["String", "Stack"],
    acceptance: "41.5%",
    description:
      "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.\n\nAn input string is valid if:\n1. Open brackets must be closed by the same type of brackets.\n2. Open brackets must be closed in the correct order.\n3. Every close bracket has a corresponding open bracket of the same type.",
    examples: [
      { input: 's = "()"', output: "true" },
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
      { input: 's = "([])"', output: "true" },
    ],
    constraints: ["1 <= s.length <= 10^4", "s consists of parentheses only '()[]{}'."],
    hints: [
      "Use a stack to keep track of unmatched opening brackets.",
      "Whenever you encounter a closing bracket, check if the top of the stack holds its matching opening bracket.",
    ],
    editorial: {
      approach:
        "Push opening brackets onto a stack. On a closing bracket, verify the stack is non-empty and the top element matches the expected opener; otherwise return false. At the end, the stack must be empty.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
    },
    functionName: "isValid",
    paramNames: ["s"],
    starterCode: {
      javascript: `function isValid(s) {\n  // Write your solution here\n  return false;\n}\n`,
      python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        # Write your solution here\n        return False\n`,
      typescript: `function isValid(s: string): boolean {\n  // Write your solution here\n  return false;\n}\n`,
      java: `class Solution {\n    public boolean isValid(String s) {\n        return false;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    bool isValid(string s) {\n        return false;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: ["()"], expected: true },
      { args: ["()[]{}"], expected: true },
      { args: ["(]"], expected: false },
    ],
    hiddenTestCases: [
      { args: ["()"], expected: true },
      { args: ["()[]{}"], expected: true },
      { args: ["(]"], expected: false },
      { args: ["([])"], expected: true },
      { args: ["([)]"], expected: false },
      { args: ["["], expected: false },
    ],
  },
  {
    id: 121,
    slug: "best-time-to-buy-and-sell-stock",
    title: "121. Best Time to Buy and Sell Stock",
    difficulty: "Easy",
    topics: ["Array", "Dynamic Programming"],
    acceptance: "54.4%",
    description:
      "You are given an array `prices` where `prices[i]` is the price of a given stock on the `i`-th day.\n\nYou want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock.\n\nReturn the maximum profit you can achieve from this transaction. If you cannot achieve any profit, return `0`.",
    examples: [
      {
        input: "prices = [7,1,5,3,6,4]",
        output: "5",
        explanation: "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5.",
      },
      {
        input: "prices = [7,6,4,3,1]",
        output: "0",
        explanation: "No transactions are done and the max profit = 0.",
      },
    ],
    constraints: ["1 <= prices.length <= 10^5", "0 <= prices[i] <= 10^4"],
    hints: ["Track the lowest price seen so far as you scan left to right, and update maxProfit at each day."],
    editorial: {
      approach:
        "Maintain minPrice = infinity and maxProfit = 0. Iterate through prices: update minPrice = min(minPrice, price), then maxProfit = max(maxProfit, price - minPrice).",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
    functionName: "maxProfit",
    paramNames: ["prices"],
    starterCode: {
      javascript: `function maxProfit(prices) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def maxProfit(self, prices: list[int]) -> int:\n        # Write your solution here\n        return 0\n`,
      typescript: `function maxProfit(prices: number[]): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int maxProfit(int[] prices) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int maxProfit(vector<int>& prices) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
    ],
    hiddenTestCases: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
      { args: [[1, 2]], expected: 1 },
      { args: [[2, 4, 1]], expected: 2 },
    ],
  },
  {
    id: 242,
    slug: "valid-anagram",
    title: "242. Valid Anagram",
    difficulty: "Easy",
    topics: ["Hash Table", "String", "Sorting"],
    acceptance: "65.7%",
    description:
      "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.\n\nAn anagram is a word or phrase formed by rearranging the letters of a different word or phrase, using all the original letters exactly once.",
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: "true" },
      { input: 's = "rat", t = "car"', output: "false" },
    ],
    constraints: ["1 <= s.length, t.length <= 5 * 10^4", "s and t consist of lowercase English letters."],
    hints: ["If the lengths differ, return false immediately. Otherwise count character frequencies."],
    editorial: {
      approach: "Count occurrences of each character in s, decrement for each character in t, and verify all counts return to zero.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
    functionName: "isAnagram",
    paramNames: ["s", "t"],
    starterCode: {
      javascript: `function isAnagram(s, t) {\n  // Write your solution here\n  return false;\n}\n`,
      python: `class Solution:\n    def isAnagram(self, s: str, t: str) -> bool:\n        return False\n`,
      typescript: `function isAnagram(s: string, t: string): boolean {\n  return false;\n}\n`,
      java: `class Solution {\n    public boolean isAnagram(String s, String t) {\n        return false;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    bool isAnagram(string s, string t) {\n        return false;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: ["anagram", "nagaram"], expected: true },
      { args: ["rat", "car"], expected: false },
    ],
    hiddenTestCases: [
      { args: ["anagram", "nagaram"], expected: true },
      { args: ["rat", "car"], expected: false },
      { args: ["a", "ab"], expected: false },
      { args: ["listen", "silent"], expected: true },
    ],
  },
  {
    id: 53,
    slug: "maximum-subarray",
    title: "53. Maximum Subarray",
    difficulty: "Medium",
    topics: ["Array", "Divide and Conquer", "Dynamic Programming"],
    acceptance: "51.3%",
    description:
      "Given an integer array `nums`, find the subarray with the largest sum, and return its sum.",
    examples: [
      {
        input: "nums = [-2,1,-3,4,-1,2,1,-5,4]",
        output: "6",
        explanation: "The subarray [4,-1,2,1] has the largest sum 6.",
      },
      { input: "nums = [1]", output: "1" },
      { input: "nums = [5,4,-1,7,8]", output: "23" },
    ],
    constraints: ["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
    hints: ["Kadane's Algorithm: at each index, decide whether to extend the previous subarray or start fresh at nums[i]."],
    editorial: {
      approach: "Use Kadane's algorithm: current = max(nums[i], current + nums[i]) and best = max(best, current).",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
    functionName: "maxSubArray",
    paramNames: ["nums"],
    starterCode: {
      javascript: `function maxSubArray(nums) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        return 0\n`,
      typescript: `function maxSubArray(nums: number[]): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
    ],
    hiddenTestCases: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
      { args: [[-3, -2, -5]], expected: -2 },
    ],
  },
  {
    id: 70,
    slug: "climbing-stairs",
    title: "70. Climbing Stairs",
    difficulty: "Easy",
    topics: ["Math", "Dynamic Programming", "Memoization"],
    acceptance: "53.2%",
    description:
      "You are climbing a staircase. It takes `n` steps to reach the top.\n\nEach time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?",
    examples: [
      {
        input: "n = 2",
        output: "2",
        explanation: "There are two ways: 1 step + 1 step, or 2 steps.",
      },
      {
        input: "n = 3",
        output: "3",
        explanation: "1+1+1, 1+2, or 2+1.",
      },
    ],
    constraints: ["1 <= n <= 45"],
    hints: ["The number of ways to reach step i is ways(i - 1) + ways(i - 2)."],
    editorial: {
      approach: "Bottom-up Fibonacci DP keeping only the previous two states in O(1) space.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
    functionName: "climbStairs",
    paramNames: ["n"],
    starterCode: {
      javascript: `function climbStairs(n) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def climbStairs(self, n: int) -> int:\n        return 0\n`,
      typescript: `function climbStairs(n: number): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int climbStairs(int n) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int climbStairs(int n) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
    ],
    hiddenTestCases: [
      { args: [1], expected: 1 },
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [5], expected: 8 },
      { args: [10], expected: 89 },
    ],
  },
  {
    id: 3,
    slug: "longest-substring-without-repeating-characters",
    title: "3. Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    topics: ["Hash Table", "String", "Sliding Window"],
    acceptance: "35.8%",
    description:
      "Given a string `s`, find the length of the longest substring without duplicate characters.",
    examples: [
      {
        input: 's = "abcabcbb"',
        output: "3",
        explanation: 'The answer is "abc", with the length of 3.',
      },
      { input: 's = "bbbbb"', output: "1" },
      { input: 's = "pwwkew"', output: "3" },
    ],
    constraints: ["0 <= s.length <= 5 * 10^4", "s consists of English letters, digits, symbols and spaces."],
    hints: ["Maintain a sliding window [left, right] and a map of each character's last seen index."],
    editorial: {
      approach: "Advance right pointer; if s[right] was seen inside the current window, jump left to lastIndex + 1.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(min(n, m))",
    },
    functionName: "lengthOfLongestSubstring",
    paramNames: ["s"],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        return 0\n`,
      typescript: `function lengthOfLongestSubstring(s: string): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: ["abcabcbb"], expected: 3 },
      { args: ["bbbbb"], expected: 1 },
      { args: ["pwwkew"], expected: 3 },
    ],
    hiddenTestCases: [
      { args: ["abcabcbb"], expected: 3 },
      { args: ["bbbbb"], expected: 1 },
      { args: ["pwwkew"], expected: 3 },
      { args: [""], expected: 0 },
      { args: ["dvdf"], expected: 3 },
    ],
  },
  {
    id: 15,
    slug: "3sum",
    title: "15. 3Sum",
    difficulty: "Medium",
    topics: ["Array", "Two Pointers", "Sorting"],
    acceptance: "35.6%",
    description:
      "Given an integer array `nums`, return all the triplets `[nums[i], nums[j], nums[k]]` such that `i != j`, `i != k`, and `j != k`, and `nums[i] + nums[j] + nums[k] == 0`.\n\nNotice that the solution set must not contain duplicate triplets.",
    examples: [
      { input: "nums = [-1,0,1,2,-1,-4]", output: "[[-1,-1,2],[-1,0,1]]" },
      { input: "nums = [0,1,1]", output: "[]" },
      { input: "nums = [0,0,0]", output: "[[0,0,0]]" },
    ],
    constraints: ["3 <= nums.length <= 3000", "-10^5 <= nums[i] <= 10^5"],
    hints: ["Sort the array first, fix one element nums[i], and solve Two Sum with two pointers on the suffix."],
    editorial: {
      approach: "Sort nums, iterate i from 0 to n-3 skipping duplicates, and use two pointers lo/hi to find pairs summing to -nums[i].",
      timeComplexity: "O(n^2)",
      spaceComplexity: "O(1) auxiliary",
    },
    functionName: "threeSum",
    paramNames: ["nums"],
    unordered: true,
    starterCode: {
      javascript: `function threeSum(nums) {\n  // Write your solution here\n  return [];\n}\n`,
      python: `class Solution:\n    def threeSum(self, nums: list[int]) -> list[list[int]]:\n        return []\n`,
      typescript: `function threeSum(nums: number[]): number[][] {\n  return [];\n}\n`,
      java: `class Solution {\n    public List<List<Integer>> threeSum(int[] nums) {\n        return new ArrayList<>();\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    vector<vector<int>> threeSum(vector<int>& nums) {\n        return {};\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
      { args: [[0, 1, 1]], expected: [] },
      { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
    ],
    hiddenTestCases: [
      { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
      { args: [[0, 1, 1]], expected: [] },
      { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
      { args: [[-2, 0, 1, 1, 2]], expected: [[-2, 0, 2], [-2, 1, 1]] },
    ],
  },
  {
    id: 238,
    slug: "product-of-array-except-self",
    title: "238. Product of Array Except Self",
    difficulty: "Medium",
    topics: ["Array", "Prefix Sum"],
    acceptance: "66.9%",
    description:
      "Given an integer array `nums`, return an array `answer` such that `answer[i]` is equal to the product of all the elements of `nums` except `nums[i]`.\n\nYou must write an algorithm that runs in `O(n)` time and without using the division operation.",
    examples: [
      { input: "nums = [1,2,3,4]", output: "[24,12,8,6]" },
      { input: "nums = [-1,1,0,-3,3]", output: "[0,0,9,0,0]" },
    ],
    constraints: ["2 <= nums.length <= 10^5", "-30 <= nums[i] <= 30"],
    hints: ["Compute prefix products left-to-right into answer, then multiply by suffix products right-to-left."],
    editorial: {
      approach: "Two passes over the array using a running prefix product and running suffix product directly inside the output array.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1) extra",
    },
    functionName: "productExceptSelf",
    paramNames: ["nums"],
    starterCode: {
      javascript: `function productExceptSelf(nums) {\n  // Write your solution here\n  return [];\n}\n`,
      python: `class Solution:\n    def productExceptSelf(self, nums: list[int]) -> list[int]:\n        return []\n`,
      typescript: `function productExceptSelf(nums: number[]): number[] {\n  return [];\n}\n`,
      java: `class Solution {\n    public int[] productExceptSelf(int[] nums) {\n        return new int[]{};\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    vector<int> productExceptSelf(vector<int>& nums) {\n        return {};\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
    ],
    hiddenTestCases: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { args: [[2, 3]], expected: [3, 2] },
    ],
  },
  {
    id: 200,
    slug: "number-of-islands",
    title: "200. Number of Islands",
    difficulty: "Medium",
    topics: ["Array", "DFS", "BFS", "Matrix"],
    acceptance: "60.5%",
    description:
      'Given an `m x n` 2D binary grid `grid` which represents a map of `"1"`s (land) and `"0"`s (water), return the number of islands.\n\nAn island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.',
    examples: [
      {
        input: 'grid = [["1","1","1","1","0"],["1","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]',
        output: "1",
      },
      {
        input: 'grid = [["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]',
        output: "3",
      },
    ],
    constraints: ["m == grid.length", "n == grid[i].length", "1 <= m, n <= 300"],
    hints: ["Iterate through every cell; when you see '1', increment count and flood-fill all connected '1's to '0'."],
    editorial: {
      approach: "Traverse the grid; on each unvisited '1', increment islands and run iterative DFS/BFS to mark the entire connected component visited.",
      timeComplexity: "O(m * n)",
      spaceComplexity: "O(m * n)",
    },
    functionName: "numIslands",
    paramNames: ["grid"],
    starterCode: {
      javascript: `function numIslands(grid) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def numIslands(self, grid: list[list[str]]) -> int:\n        return 0\n`,
      typescript: `function numIslands(grid: string[][]): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int numIslands(char[][] grid) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int numIslands(vector<vector<char>>& grid) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      {
        args: [[["1", "1", "1", "1", "0"], ["1", "1", "0", "1", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "0", "0", "0"]]],
        expected: 1,
      },
      {
        args: [[["1", "1", "0", "0", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "1", "0", "0"], ["0", "0", "0", "1", "1"]]],
        expected: 3,
      },
    ],
    hiddenTestCases: [
      {
        args: [[["1", "1", "1", "1", "0"], ["1", "1", "0", "1", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "0", "0", "0"]]],
        expected: 1,
      },
      {
        args: [[["1", "1", "0", "0", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "1", "0", "0"], ["0", "0", "0", "1", "1"]]],
        expected: 3,
      },
      { args: [[["0"]]], expected: 0 },
    ],
  },
  {
    id: 42,
    slug: "trapping-rain-water",
    title: "42. Trapping Rain Water",
    difficulty: "Hard",
    topics: ["Array", "Two Pointers", "Stack", "Dynamic Programming"],
    acceptance: "63.2%",
    description:
      "Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.",
    examples: [
      {
        input: "height = [0,1,0,2,1,0,1,3,2,1,2,1]",
        output: "6",
        explanation: "6 units of rain water are trapped between the bars.",
      },
      { input: "height = [4,2,0,3,2,5]", output: "9" },
    ],
    constraints: ["n == height.length", "1 <= n <= 2 * 10^4", "0 <= height[i] <= 10^5"],
    hints: ["Water above index i depends on min(maxLeft[i], maxRight[i]) - height[i]. Can you track both with two pointers in O(1) space?"],
    editorial: {
      approach:
        "Use two pointers left and right with leftMax and rightMax. Advance the pointer on the smaller side, adding maxSide - height[ptr] to total water.",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
    },
    functionName: "trap",
    paramNames: ["height"],
    starterCode: {
      javascript: `function trap(height) {\n  // Write your solution here\n  return 0;\n}\n`,
      python: `class Solution:\n    def trap(self, height: list[int]) -> int:\n        return 0\n`,
      typescript: `function trap(height: number[]): number {\n  return 0;\n}\n`,
      java: `class Solution {\n    public int trap(int[] height) {\n        return 0;\n    }\n}\n`,
      cpp: `class Solution {\npublic:\n    int trap(vector<int>& height) {\n        return 0;\n    }\n};\n`,
    },
    sampleTestCases: [
      { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
    ],
    hiddenTestCases: [
      { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      { args: [[2, 0, 2]], expected: 2 },
    ],
  },
];

export function wrapResumeQuestionAsProblem(
  idx: number,
  question: string,
  skills: string[],
  field: string,
): CodingProblem {
  const clean = question.trim();
  const shortTitle = clean.replace(/[?.]+$/, "");
  const titleText = shortTitle.length > 62 ? `${shortTitle.slice(0, 59).trimEnd()}...` : shortTitle;
  const qLower = clean.toLowerCase();
  const difficulty: Difficulty =
    qLower.includes("architect") || qLower.includes("scale") || qLower.includes("distributed") || qLower.includes("strategy")
      ? "Hard"
      : idx % 2 === 1
      ? "Medium"
      : "Easy";

  const matchedTopics = skills.filter((s) => qLower.includes(s.toLowerCase())).slice(0, 3);
  const topics = matchedTopics.length > 0 ? matchedTopics : skills.length > 0 ? skills.slice(0, 2) : [field || "Resume"];

  return {
    id: 1000 + idx,
    slug: `resume-q-${idx + 1}`,
    kind: "case",
    title: `${idx + 1}. ${titleText}`,
    difficulty,
    topics,
    acceptance: "Resume-Grounded",
    description: `${clean}\n\nWrite a clear, structured, interview-ready response grounded in your actual resume projects, coursework, or experience.`,
    examples: [
      {
        input: `Profile: ${field || "Uploaded Resume"} (${topics.join(", ")})`,
        output: "Direct explanation + concrete resume example + trade-offs or measurable outcome.",
        explanation: "Tie your explanation to real work on your resume rather than generic definitions.",
      },
    ],
    constraints: [
      "Directly answer the question accurately",
      "Include a real project, internship, or practical example from your resume",
      "Explain trade-offs, edge cases, or measurable outcomes",
    ],
    hints: [
      "Structure your answer with STAR (Situation, Task, Action, Result) or Concept -> Example -> Trade-offs.",
      "Aim for a concise 60-90 second verbal or written explanation.",
    ],
    editorial: {
      approach:
        "Start with a 1-sentence direct answer, illustrate it with a specific project or experience from your resume, and conclude with trade-offs or quantified impact.",
      timeComplexity: "60-90s delivery",
      spaceComplexity: "STAR Rubric",
    },
    functionName: "answer",
    paramNames: ["rubric_check"],
    starterCode: {
      javascript: `// Prompt: ${clean}\n\nSituation / Context:\n\nTask / Objective:\n\nAction / Key Decisions:\n\nResult / Impact:\n`,
      python: `# Prompt: ${clean}\n\nSituation / Context:\n\nTask / Objective:\n\nAction / Key Decisions:\n\nResult / Impact:\n`,
      typescript: `// Prompt: ${clean}\n\n`,
      java: `// Prompt: ${clean}\n\n`,
      cpp: `// Prompt: ${clean}\n\n`,
    },
    sampleTestCases: [
      { args: ["Core Concept Accuracy"], expected: "Accurate & domain-relevant explanation" },
      { args: ["Resume Context & Example"], expected: "Grounded in your project or experience" },
      { args: ["Clarity & Structure"], expected: "Concise, structured, and actionable" },
    ],
    hiddenTestCases: [
      { args: ["Core Concept Accuracy"], expected: "Accurate & domain-relevant explanation" },
      { args: ["Resume Context & Example"], expected: "Grounded in your project or experience" },
      { args: ["Clarity & Structure"], expected: "Concise, structured, and actionable" },
    ],
  };
}
