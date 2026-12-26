"""Private mentor notes for each practice problem.

The web app (web/lib/problems/) owns the statement and tests. These notes are
what the mentor knows as the "senior dev": the key insight, common mistakes and a
ladder of hints. Keep the ids in sync with the web app.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class MentorNotes:
    id: str
    difficulty: str
    title: str
    signature: str
    statement: str
    insight: str
    pitfalls: list[str] = field(default_factory=list)
    hint_ladder: list[str] = field(default_factory=list)
    optimal: str = ""


PROBLEMS: dict[str, MentorNotes] = {
    p.id: p
    for p in [
        MentorNotes(
            id="fizz-buzz",
            difficulty="Easy",
            title="Fizz Buzz",
            signature="function fizzBuzz(n)",
            statement="Return a list of strings for 1 to n: Fizz for multiples of 3, Buzz for multiples of 5, FizzBuzz for both, otherwise the number as a string.",
            insight="Check for a multiple of 15 before 3 and 5, or build the word piece by piece and fall back to the number when it is empty.",
            pitfalls=[
                "Checking 3 or 5 before both, so FizzBuzz never appears",
                "Returning numbers instead of strings",
                "Counting from 0 instead of 1",
                "Printing instead of returning the list",
            ],
            hint_ladder=[
                "What should happen at fifteen, and which of your conditions would catch it first?",
                "The remainder operator tells you if a number divides evenly. Which order of checks is safe?",
                "Loop from one to n, start with an empty word, add Fizz and Buzz where they fit, and use the number if the word is still empty.",
            ],
            optimal="O(n) time, O(n) for the output.",
        ),
        MentorNotes(
            id="contains-duplicate",
            difficulty="Easy",
            title="Contains Duplicate",
            signature="function containsDuplicate(nums)",
            statement="Return true if any number appears at least twice.",
            insight="Walk once and remember every number in a set. A number that is already in the set is a duplicate. Comparing the set's size with the list's length does the same.",
            pitfalls=[
                "Two loops give O(n squared); fine as a first step but ask if they can do better",
                "Searching with includes inside a loop is a hidden second loop",
                "Returning false too early, inside the loop",
            ],
            hint_ladder=[
                "When you look at a number, what would you need to know about the ones before it?",
                "Which collection can tell you straight away if it already holds something?",
                "Go through the list once; if the set already has the number return true, otherwise add it; after the loop return false.",
            ],
            optimal="O(n) time, O(n) space with a set. Sorting first gives O(n log n) time with less memory.",
        ),
        MentorNotes(
            id="two-sum",
            difficulty="Easy",
            title="Two Sum",
            signature="function twoSum(nums, target)",
            statement="Return indices of the two numbers in nums that add up to target. Exactly one answer exists; an element can't be used twice.",
            insight="For each number, the partner you need is target minus that number. Remember numbers you've already seen in a hash map from value to index, and check for the partner before inserting the current number.",
            pitfalls=[
                "Nested loops give O(n squared); fine as a first step but ask if they can do better",
                "Inserting the current number before checking can pair an element with itself",
                "Returning values instead of indices",
            ],
            hint_ladder=[
                "If you're looking at the number 2 and the target is 9, what number are you hoping to find?",
                "What data structure answers 'have I seen this value before?' in constant time?",
                "Walk the array once; for each number compute the complement, look it up, otherwise store the number with its index.",
            ],
            optimal="O(n) time, O(n) space with a hash map.",
        ),
        MentorNotes(
            id="valid-palindrome",
            difficulty="Easy",
            title="Valid Palindrome",
            signature="function isPalindrome(s)",
            statement="Ignoring everything but letters and digits, and ignoring case, return true if s reads the same both ways.",
            insight="Either clean the string and compare it with its reverse, or walk two pointers inwards and skip the characters that don't count.",
            pitfalls=[
                "Forgetting to make the case equal",
                "Removing the digits too, for example '0P'",
                "Letting a pointer run past the end while it skips symbols",
            ],
            hint_ladder=[
                "Which characters should you ignore before you compare anything?",
                "If you put one finger at each end, what do you compare, and when do you move a finger?",
                "Lower-case the string, drop everything that isn't a letter or digit, then compare characters from both ends until they meet.",
            ],
            optimal="O(n) time. O(1) extra space with two pointers.",
        ),
        MentorNotes(
            id="valid-anagram",
            difficulty="Easy",
            title="Valid Anagram",
            signature="function isAnagram(s, t)",
            statement="Return true if t uses exactly the same letters as s, each the same number of times.",
            insight="If the lengths differ the answer is false. Otherwise count the letters of s, and count down with t; a letter that runs out means false.",
            pitfalls=[
                "Only checking that the same letters appear, not how often, for example 'aacc' and 'ccac'",
                "Forgetting that t may be longer than s",
                "Comparing two arrays with triple equals, which compares references",
            ],
            hint_ladder=[
                "Is it enough that both words have the same letters?",
                "What could you keep for each letter while you walk through the first word?",
                "Count each letter of the first word in a map, subtract for the second word, and stop when a count would go below zero.",
            ],
            optimal="O(n) time, O(1) space for 26 letters. Sorting both is O(n log n).",
        ),
        MentorNotes(
            id="move-zeroes",
            difficulty="Easy",
            title="Move Zeroes",
            signature="function moveZeroes(nums)",
            statement="Move all zeroes to the end, keep the order of the others, and return the list.",
            insight="Keep a pointer to the next place for a non-zero number. Walk the list; whenever a number isn't zero, swap it into that place and move the pointer.",
            pitfalls=[
                "Sorting changes the order of the other numbers",
                "Removing items while looping over the same list skips some of them",
                "Forgetting to return the list",
            ],
            hint_ladder=[
                "If you only wrote down the numbers that aren't zero, what would be left to add?",
                "Could you write them into the front of the same list? What must you remember for that?",
                "Walk once with a pointer for the next free place; put each non-zero number there, then fill the rest with zeroes.",
            ],
            optimal="O(n) time, O(1) extra space.",
        ),
        MentorNotes(
            id="best-time-stock",
            difficulty="Easy",
            title="Best Time to Buy and Sell Stock",
            signature="function maxProfit(prices)",
            statement="Buy one day and sell a later day; return the maximum profit or 0.",
            insight="Sweep left to right keeping the lowest price seen so far; at each day the best sale is today's price minus that minimum.",
            pitfalls=[
                "Using the global minimum and maximum ignores that you must buy before you sell",
                "Starting max profit at a negative value instead of 0",
            ],
            hint_ladder=[
                "If you sell today, which earlier day would you have wanted to buy on?",
                "Can you keep that best buying price as you walk forward, instead of looking back each time?",
                "Track minPrice and maxProfit in one pass; update minPrice first or profit first, and think about which order is correct.",
            ],
            optimal="O(n) time, O(1) space.",
        ),
        MentorNotes(
            id="valid-parentheses",
            difficulty="Easy",
            title="Valid Parentheses",
            signature="function isValid(s)",
            statement="Return true if every bracket in s is closed by the same type in the correct order.",
            insight="The most recent unmatched opener must be closed first: last in, first out, so use a stack. Push openers; on a closer, the top of the stack must be its matching opener.",
            pitfalls=[
                "Only counting brackets misses order, like '([)]'",
                "Forgetting to check the stack is empty at the end, like '(('",
                "Popping from an empty stack on a leading closer",
            ],
            hint_ladder=[
                "When you see a closing bracket, which opening bracket must it match: the first one or the most recent one?",
                "Which data structure gives you the most recent item first?",
                "Push openers; on a closer, pop and compare with a map of closer to opener; at the end the stack must be empty.",
            ],
            optimal="O(n) time, O(n) space with a stack.",
        ),
        MentorNotes(
            id="binary-search",
            difficulty="Easy",
            title="Binary Search",
            signature="function search(nums, target)",
            statement="Return the index of target in a sorted list, or -1.",
            insight="Look at the middle. If it is too small the target can only be on the right, otherwise only on the left. Halve the range until it is empty.",
            pitfalls=[
                "Using less than instead of less than or equal in the loop, which misses the last place",
                "Moving a border to the middle instead of past it, which never ends",
                "A middle that isn't a whole number",
            ],
            hint_ladder=[
                "If the middle number is too small, which half can you forget?",
                "Which two values describe the part of the list where the target can still be?",
                "Keep a low and a high index; while low isn't past high, look at the middle and move one border just past it.",
            ],
            optimal="O(log n) time, O(1) space: about 20 steps for a million numbers.",
        ),
        MentorNotes(
            id="climbing-stairs",
            difficulty="Easy",
            title="Climbing Stairs",
            signature="function climbStairs(n)",
            statement="Count distinct ways to climb n steps taking 1 or 2 steps at a time.",
            insight="To stand on step n your last move came from step n minus 1 or n minus 2, so ways(n) = ways(n-1) + ways(n-2). That is Fibonacci; keep two variables.",
            pitfalls=[
                "Plain recursion without memo is exponential and times out at n = 45",
                "Off-by-one base cases: ways(1) = 1, ways(2) = 2",
            ],
            hint_ladder=[
                "Think about your very last move onto step n. Where could you have been standing just before?",
                "So how does the answer for n relate to the answers for smaller steps?",
                "Build it bottom up from the base cases, keeping only the previous two answers.",
            ],
            optimal="O(n) time, O(1) space.",
        ),
        MentorNotes(
            id="maximum-subarray",
            difficulty="Medium",
            title="Maximum Subarray",
            signature="function maxSubArray(nums)",
            statement="Return the largest sum of a part of the list without gaps, at least one number long.",
            insight="Kadane's algorithm: the best sum that ends here is this number alone, or this number plus the best sum that ended just before. Keep the best of all of these.",
            pitfalls=[
                "Starting the best at 0 fails when every number is negative",
                "Resetting to 0 instead of comparing with the number itself",
                "Trying every start and end is O(n squared) or worse",
            ],
            hint_ladder=[
                "When is it a bad idea to carry on with the sum you have so far?",
                "Suppose you know the best sum that ends at the previous number. How do you get the one that ends here?",
                "Walk once; the sum here is the larger of the number and the number plus the sum before; keep the largest you have seen.",
            ],
            optimal="O(n) time, O(1) space.",
        ),
        MentorNotes(
            id="product-except-self",
            difficulty="Medium",
            title="Product of Array Except Self",
            signature="function productExceptSelf(nums)",
            statement="For every position return the product of all other numbers, without division.",
            insight="The answer is the product of everything on the left times the product of everything on the right. One walk from the left and one from the right fill both in.",
            pitfalls=[
                "Dividing the total breaks when there is a zero, and isn't allowed",
                "Multiplying again for each position is O(n squared)",
                "Including the number itself in its left or right product",
            ],
            hint_ladder=[
                "For one position, which two groups of numbers do you multiply?",
                "Could you prepare the products of everything to the left of each position in one walk?",
                "First walk from the left and store the running product before each position; then walk from the right and multiply by the running product after it.",
            ],
            optimal="O(n) time, O(1) extra space besides the answer.",
        ),
        MentorNotes(
            id="group-anagrams",
            difficulty="Medium",
            title="Group Anagrams",
            signature="function groupAnagrams(words)",
            statement="Put words made of the same letters into groups. Any order is fine.",
            insight="All anagrams share one key: their sorted letters, or their letter counts. Use a map from that key to the list of words.",
            pitfalls=[
                "Comparing every word with every other word is slow",
                "Using a set of letters as the key mixes up words such as 'aab' and 'abb'",
                "Using an array as a map key: two equal arrays are different keys",
            ],
            hint_ladder=[
                "What do 'eat', 'tea' and 'ate' have in common that you could write down?",
                "If anagrams gave you the same text, which data structure could collect them?",
                "For each word make a key from its sorted letters, and push the word into the map entry of that key; return the map's values.",
            ],
            optimal="O(n times k log k) for n words of k letters; O(n times k) with letter counts as the key.",
        ),
        MentorNotes(
            id="longest-substring",
            difficulty="Medium",
            title="Longest Substring Without Repeating Characters",
            signature="function lengthOfLongestSubstring(s)",
            statement="Return the length of the longest substring of s with all distinct characters.",
            insight="Sliding window: expand the right edge; when the new character is already inside the window, move the left edge just past its previous occurrence. A map from character to last index lets the left edge jump.",
            pitfalls=[
                "Moving the left edge backwards, for example on 'abba'; use max(left, lastIndex + 1)",
                "Checking every substring is O(n cubed)",
                "Forgetting the empty string returns 0",
            ],
            hint_ladder=[
                "If 'abc' has no repeats and the next letter is 'a', do you really need to restart from scratch?",
                "Picture a window with a left and a right edge. Which edge moves when you see a duplicate?",
                "Keep a map of each character's last index; when you see a repeat inside the window, jump left to one past it, then update the best length.",
            ],
            optimal="O(n) time, O(alphabet) space.",
        ),
        MentorNotes(
            id="merge-intervals",
            difficulty="Medium",
            title="Merge Intervals",
            signature="function merge(intervals)",
            statement="Merge all overlapping intervals and return them sorted by start. Touching intervals like [1,4] and [4,5] merge.",
            insight="Sort by start. Then any overlap can only be with the last merged interval: if the current start is at most the last end, extend the end to the max; otherwise start a new interval.",
            pitfalls=[
                "Not sorting first",
                "Using the current end instead of the max end, for example [1,4] and [2,3]",
                "Using strict less than, so touching intervals don't merge",
            ],
            hint_ladder=[
                "Would this be easier if the intervals arrived in some particular order?",
                "After sorting by start, which previous interval could the current one possibly overlap with?",
                "Keep a result list; compare each interval with the last one in the result, then either extend its end with max or push a new interval.",
            ],
            optimal="O(n log n) for the sort, O(n) output.",
        ),
        MentorNotes(
            id="container-most-water",
            difficulty="Medium",
            title="Container With Most Water",
            signature="function maxArea(heights)",
            statement="Pick two walls that hold the most water: distance times the lower wall.",
            insight="Start with the two outer walls. The lower one limits the water, so moving the higher one can never help: always move the lower one inwards.",
            pitfalls=[
                "Trying all pairs is O(n squared) and too slow for the big test",
                "Using the higher wall instead of the lower one",
                "Counting the walls instead of the distance between them",
            ],
            hint_ladder=[
                "What limits the water between two walls?",
                "If you start with the widest pair, which of the two walls could you give up without losing anything?",
                "Put a pointer at each end, measure, then move the pointer at the lower wall inwards, until they meet.",
            ],
            optimal="O(n) time, O(1) space.",
        ),
        MentorNotes(
            id="three-sum",
            difficulty="Medium",
            title="Three Sum",
            signature="function threeSum(nums)",
            statement="Return all different groups of three numbers that add up to zero.",
            insight="Sort. Fix the first number, then find the other two with two pointers in the rest. Skip equal numbers so that no group appears twice.",
            pitfalls=[
                "Returning the same values several times, for example with many zeroes",
                "Three loops are O(n cubed)",
                "After a match, moving only one pointer or not skipping equal numbers",
                "The sort function without a comparer sorts numbers as text",
            ],
            hint_ladder=[
                "If you fix one number, what does the problem become for the other two?",
                "How would sorting help you find the pair, and also avoid repeats?",
                "Sort; for each first number use a left and a right pointer; move left if the sum is too small, right if it's too big; skip equal neighbours.",
            ],
            optimal="O(n squared) time, O(1) extra space besides sorting.",
        ),
        MentorNotes(
            id="top-k-frequent",
            difficulty="Medium",
            title="Top K Frequent Elements",
            signature="function topKFrequent(nums, k)",
            statement="Return the k numbers that appear most often, in any order.",
            insight="Count with a map. A number can appear at most n times, so put the numbers into buckets by count and read the buckets from the top.",
            pitfalls=[
                "Returning the largest numbers instead of the most frequent ones",
                "Object keys turn numbers into strings",
                "Sorting the whole list by count works, but isn't the fastest",
            ],
            hint_ladder=[
                "What do you need to know about each number before you can choose?",
                "Once you have the counts, how large can a count be at most?",
                "Count with a map, make a list of buckets where index means count, then collect numbers from the last bucket backwards until you have k.",
            ],
            optimal="O(n) time and space with buckets; O(n log n) with sorting.",
        ),
        MentorNotes(
            id="number-of-islands",
            difficulty="Medium",
            title="Number of Islands",
            signature="function countIslands(grid)",
            statement="Count groups of ones that touch on a side, in a grid of 0 and 1.",
            insight="Scan the grid. Every land cell you haven't visited starts a new island: count it, then visit everything connected to it so it isn't counted again.",
            pitfalls=[
                "Counting diagonal neighbours as connected",
                "Not marking a cell as visited, which never ends",
                "Looking outside the grid without a check",
                "Marking a cell too late, so it is added many times",
            ],
            hint_ladder=[
                "When you find a piece of land, how do you avoid counting the same island again?",
                "What could you do with all the land that is connected to this piece, before you go on?",
                "Loop over the cells; on unvisited land add one to the count, then use a stack or recursion to mark every connected land cell.",
            ],
            optimal="O(rows times columns) time and space.",
        ),
        MentorNotes(
            id="coin-change",
            difficulty="Medium",
            title="Coin Change",
            signature="function coinChange(coins, amount)",
            statement="Return the smallest number of coins that make the amount, or -1.",
            insight="The best for an amount is one more than the best for the amount minus some coin. Build the answers up from zero.",
            pitfalls=[
                "Taking the biggest coin first is wrong, for example 1, 3, 4 and the amount 6",
                "Plain recursion solves the same amounts again and again and is too slow",
                "Forgetting -1 when it can't be done, or 0 for the amount 0",
            ],
            hint_ladder=[
                "Suppose the last coin you add is a two. What was the amount before it?",
                "If you knew the best answer for every smaller amount, how would you get this one?",
                "Make a list with the best count for each amount from zero up; for each amount try every coin that fits and take the smallest count plus one.",
            ],
            optimal="O(amount times coins) time, O(amount) space.",
        ),
        MentorNotes(
            id="trapping-rain-water",
            difficulty="Hard",
            title="Trapping Rain Water",
            signature="function trap(heights)",
            statement="Return how much rain stays between the bars.",
            insight="Above a bar the water reaches the lower of the highest bar on its left and the highest on its right. With two pointers, the side with the lower wall is already decided, so it can be settled and moved.",
            pitfalls=[
                "Looking only at the direct neighbours",
                "Searching both sides again for each bar is O(n squared) and too slow for the big test",
                "Adding a negative amount when the bar is higher than the walls",
                "Water can't stay at the two ends",
            ],
            hint_ladder=[
                "Think about one single bar. What decides how high the water above it can get?",
                "You need the highest wall on each side of every bar. Could you prepare those, or keep them while you walk?",
                "Put a pointer at each end and keep the highest wall seen from each side; handle the lower side, add its highest wall minus the bar, and move inwards.",
            ],
            optimal="O(n) time, O(1) space with two pointers; O(n) space with two prepared lists.",
        ),
        MentorNotes(
            id="sliding-window-maximum",
            difficulty="Hard",
            title="Sliding Window Maximum",
            signature="function maxSlidingWindow(nums, k)",
            statement="Return the largest number in each window of k numbers.",
            insight="Keep a queue of positions whose numbers go down. A new number removes all smaller ones from the back, because they can never be the largest again. The front is always the maximum.",
            pitfalls=[
                "Searching each window again is O(n times k) and too slow for the big test",
                "Storing the numbers instead of their positions, so you can't tell when one leaves the window",
                "Using shift on a long array can be slow: keep a head index instead",
            ],
            hint_ladder=[
                "When a big number enters the window, which numbers before it still matter?",
                "What if you kept only the candidates that could still become the maximum, in order?",
                "Keep positions in a queue with falling values; remove smaller ones from the back, remove the front when it leaves the window, and read the maximum from the front.",
            ],
            optimal="O(n) time, O(k) space: each number enters and leaves the queue once.",
        ),
        MentorNotes(
            id="largest-rectangle",
            difficulty="Hard",
            title="Largest Rectangle in a Histogram",
            signature="function largestRectangle(heights)",
            statement="Return the area of the largest rectangle that fits inside the bars.",
            insight="The best rectangle is as high as one of its bars. For each bar find the first lower bar on each side. A stack of rising bars finds both in one walk: when a lower bar comes, the taller ones are finished.",
            pitfalls=[
                "Spreading out from each bar is O(n squared) and too slow for the big test",
                "Forgetting the bars that are still on the stack at the end",
                "A wrong width after popping: it reaches back to the bar that is now on top of the stack",
            ],
            hint_ladder=[
                "If the rectangle is exactly as high as one bar, how far can it reach to the left and right?",
                "Which bars are you still waiting for an answer for, when the heights keep rising?",
                "Keep a stack of positions with rising heights; when a lower bar comes, pop the taller ones and work out their area between the new bar and the one below on the stack; add a bar of height zero at the end.",
            ],
            optimal="O(n) time, O(n) space.",
        ),
        MentorNotes(
            id="longest-valid-parentheses",
            difficulty="Hard",
            title="Longest Valid Parentheses",
            signature="function longestValidParentheses(s)",
            statement="Return the length of the longest part without gaps that is correctly closed.",
            insight="Keep a stack of positions, starting with minus one as the last place where nothing valid can cross. After closing a bracket, the length is the current position minus the top of the stack.",
            pitfalls=[
                "Counting all matched pairs, although they aren't next to each other, for example '()(()'",
                "Starting without a base position, which gives lengths that are off by one",
                "Checking every part of the string is far too slow for the big test",
            ],
            hint_ladder=[
                "In '()(()', which brackets stay without a partner, and what do they do to the string?",
                "What if you kept positions on the stack instead of brackets?",
                "Push positions of opening brackets; on a closing one pop; if the stack is empty push this position as the new base, otherwise the length is this position minus the top.",
            ],
            optimal="O(n) time, O(n) space; O(1) space with two counters and a walk from each side.",
        ),
        MentorNotes(
            id="minimum-window",
            difficulty="Hard",
            title="Minimum Window Substring",
            signature="function minWindow(s, t)",
            statement="Return the shortest part of s that contains every character of t, as often as in t, or an empty string.",
            insight="Grow the window on the right until it has everything, then shrink it on the left while it still does. Count what is needed, and how many characters are still missing.",
            pitfalls=[
                "Ignoring how often a character is needed, for example t is 'aa'",
                "Comparing complete counts at each step is slow",
                "Saving the window after shrinking too far",
                "Counting an extra character as progress",
            ],
            hint_ladder=[
                "Once a window has everything, what can you try to do with its left end?",
                "How could a single number tell you if the window is complete?",
                "Count the characters you need; move the right end and lower the number that is missing; while nothing is missing, save the window if it's shorter and move the left end.",
            ],
            optimal="O(n) time, O(alphabet) space.",
        ),
        MentorNotes(
            id="first-missing-positive",
            difficulty="Hard",
            title="First Missing Positive",
            signature="function firstMissingPositive(nums)",
            statement="Return the smallest whole number from 1 up that isn't in the list.",
            insight="The answer is between 1 and n plus 1. So use the list itself: put each number x between 1 and n into place x minus 1 by swapping. The first place with the wrong number gives the answer.",
            pitfalls=[
                "Sorting is O(n log n)",
                "Repeated numbers make a swap loop never end, unless you check that the target place is already right",
                "Forgetting the answer n plus 1 when all numbers are there",
            ],
            hint_ladder=[
                "With five numbers in the list, what is the largest answer you could ever get?",
                "If every number between one and n had its own place, where would the number three belong?",
                "Swap each number that fits into its own place until that place is right; then walk once and return the first place that holds the wrong number.",
            ],
            optimal="O(n) time, O(1) extra space. A set gives O(n) space.",
        ),
        MentorNotes(
            id="edit-distance",
            difficulty="Hard",
            title="Edit Distance",
            signature="function editDistance(from, to)",
            statement="Return the smallest number of added, removed or replaced characters that turns from into to.",
            insight="Compare the ends of both words. Equal characters cost nothing. Otherwise it is one more than the best of three smaller problems: replace, remove or add. Fill a table for all beginnings of the words.",
            pitfalls=[
                "Only comparing the same positions misses added and removed characters",
                "Plain recursion solves the same parts again and again and is far too slow",
                "Forgetting the first row and column, where one word is empty",
            ],
            hint_ladder=[
                "If both words end with the same letter, does that letter matter?",
                "If the last letters differ, which three things could you do, and what is left to solve after each?",
                "Make a table where each cell is the answer for the first i letters of one word and the first j of the other; fill it from the empty words up.",
            ],
            optimal="O(n times m) time, O(min of n and m) space with one row.",
        ),
        MentorNotes(
            id="n-queens",
            difficulty="Hard",
            title="N Queens",
            signature="function countQueens(n)",
            statement="Count the ways to put n queens on an n by n board so that none attacks another.",
            insight="Place one queen per row and go back when none fits. On one diagonal row minus column is the same everywhere, and on the other row plus column, so three sets tell you at once if a square is free.",
            pitfalls=[
                "Forgetting one of the two diagonals",
                "Not undoing a placement before the next try",
                "Checking the whole board for every square is slow",
                "Counting unfinished boards",
            ],
            hint_ladder=[
                "How many queens can there be in one row? What does that say about how to search?",
                "What is the same for all squares on one diagonal?",
                "Go row by row; for each column that isn't attacked, remember the column and both diagonals, solve the next row, then forget them again; count when you pass the last row.",
            ],
            optimal="About n factorial time, O(n) space.",
        ),
        MentorNotes(
            id="word-ladder",
            difficulty="Hard",
            title="Word Ladder",
            signature="function wordLadder(begin, end, words)",
            statement="Return how many words the shortest ladder from begin to end has, changing one letter at a time through the list, or 0.",
            insight="Words are points, and two words that differ in one letter are connected. The shortest way is a breadth-first search: all words one step away, then two, and so on.",
            pitfalls=[
                "Counting steps instead of words, which is one too few",
                "Depth-first search finds a way, but not the shortest",
                "Not removing visited words, which goes round in circles",
                "Not returning 0 when the end word isn't in the list",
            ],
            hint_ladder=[
                "From 'hit', which words can you reach in a single step?",
                "If you explore everything one step away before anything two steps away, what do you know when you first meet the end word?",
                "Keep the words of the current level; find all unvisited words one letter away, mark them, and make them the next level; count levels until you reach the end word.",
            ],
            optimal="O(words squared times length) with comparisons; O(words times length times 26) by trying each letter.",
        ),
        MentorNotes(
            id="median-two-arrays",
            difficulty="Hard",
            title="Median of Two Sorted Arrays",
            signature="function findMedian(a, b)",
            statement="Return the median of two sorted lists taken together.",
            insight="Cut both lists so that the left parts together hold half of all numbers. The cut is right when no number on the left is larger than one on the right. Search the cut in the shorter list with binary search.",
            pitfalls=[
                "Forgetting to average the two middle numbers when the total is even",
                "Sorting numbers without a comparer sorts them as text",
                "Reading past the end when one list is empty or the cut is at a border",
            ],
            hint_ladder=[
                "If you merged them, which position or positions would you need?",
                "Do you have to merge everything, or can you stop halfway?",
                "First solve it by merging up to the middle. For the fast way, choose how many numbers the left half takes from the shorter list, and move that cut with binary search until both sides fit.",
            ],
            optimal="O(log of the shorter length) time, O(1) space; O(n plus m) by merging.",
        ),
    ]
}

DEFAULT_PROBLEM_ID = "two-sum"


def problem_catalog() -> str:
    """All problems by difficulty, for the open_problem tool."""
    levels: dict[str, list[str]] = {}
    for p in PROBLEMS.values():
        levels.setdefault(p.difficulty, []).append(f"{p.id} ({p.title})")
    return " ".join(f"{level}: {', '.join(names)}." for level, names in levels.items())
