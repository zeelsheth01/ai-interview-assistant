import { describe, expect, it } from "vitest";
import { LEETCODE_PROBLEMS } from "../data/leetcodeProblems";
import { executeProblemCode } from "./codeRunner";

describe("executeProblemCode (JavaScript)", () => {
  it("accepts the Two Sum starter solution against all test cases", async () => {
    const twoSum = LEETCODE_PROBLEMS[0];
    const res = await executeProblemCode({
      language: "javascript",
      code: twoSum.starterCode.javascript,
      problemTitle: twoSum.title,
      functionName: twoSum.functionName,
      testCases: twoSum.hiddenTestCases,
      unordered: twoSum.unordered,
    });

    expect(res.status).toBe("Accepted");
    expect(res.results).toHaveLength(twoSum.hiddenTestCases.length);
    expect(res.results.every((r) => r.passed)).toBe(true);
  });

  it("reports Wrong Answer when output does not match expected", async () => {
    const twoSum = LEETCODE_PROBLEMS[0];
    const res = await executeProblemCode({
      language: "javascript",
      code: "function twoSum(nums, target) { return [0, 0]; }",
      problemTitle: twoSum.title,
      functionName: twoSum.functionName,
      testCases: twoSum.sampleTestCases,
      unordered: twoSum.unordered,
    });

    expect(res.status).toBe("Wrong Answer");
    expect(res.results.some((r) => !r.passed)).toBe(true);
  });

  it("reports Compile Error on invalid syntax", async () => {
    const twoSum = LEETCODE_PROBLEMS[0];
    const res = await executeProblemCode({
      language: "javascript",
      code: "function twoSum( { return",
      problemTitle: twoSum.title,
      functionName: twoSum.functionName,
      testCases: twoSum.sampleTestCases,
    });

    expect(res.status).toBe("Compile Error");
    expect(res.error).toBeTruthy();
  });
});
