# A family courtyard in six steps

Open [Kissa](https://kissa-sage.vercel.app/demo) and choose **Sample courtyard**. The people and stories in this walkthrough are fictional. Use the first two steps without signing in. Sample edits disappear when you leave.

## 1. Ask who planted the neem

Choose **Ask the room**, type **Who planted the neem?** and press **Ask**. Kissa selects the tree and quotes Nani in Hindi. Replace the question with **spaceship** and press **Ask** again to check the no-match case. [The matcher](../../../lib/placement/answer.ts) compares words in existing memories and captions. It does not generate a family history.

![Nani's story beside the selected neem](ask.jpg)

## 2. Let two generations read together

Choose **The whole room, in your language** in the toolbar. With English selected, the [reader](../../../components/studio/RoomLanguage.tsx) displays all four English captions alongside the Hindi originals. Select Chacha to visit the radio. The sample uses generated Hindi voices and prepared English captions.

![Four Hindi stories with English captions](languages.jpg)

## 3. Find a story by meaning

For steps 3–5, sign in, reopen the courtyard and choose **Add a memory → Story tools**. Check the selected material before giving permission. The live tests below used a temporary account and synthetic inputs on December 27. **Try sample** uses examples without sending files. The [browser](../../../components/studio/MemoryTools.tsx), [authenticated handler](../../../app/api/story-tools/route.ts) and [provider tests](../../../integration/tools.test.ts) show the full path.

Choose **Find a story**, select the four sample stories and search for **What did we listen to in the evenings?** The live [Token Factory embeddings request](../../../lib/sarvamTools.server.ts#L101-L112) ranked Chacha’s Hindi memory of Vividh Bharati first and offered **Visit radio-1**.

![English search returning a Hindi memory and the radio link](search.jpg)

## 4. Bring in a recipe

Choose **Read a note**. Select a JPG or PNG and its written language. The live [Document AI extraction](../../../lib/sarvamTools.server.ts#L129-L162) returned the title and both instructions from this sample recipe. Read the draft, correct mistakes, then choose whether to keep it. The example uses typeset text. Handwriting accuracy has not been assessed here.

![Fictional recipe alongside the editable extraction](document.jpg)

## 5. Check a spoken memory

Choose **Dictate**. Supply a short clip you have permission to share, then **Transcribe clip**. Compare **Original transcript** with the cleaned text before choosing **Use as draft**. The live [Dictate call](../../../lib/sarvamTools.server.ts#L113-L128) returned a draft describing a courtyard, a tree and a radio.

![Dictate result for a synthetic clip](dictate.jpg)

## 6. Give the speaker control

In a shared room, select a confirmed charpai or neem and open **Memories → Stories → Add a story**. Write a few words, record, preview and opt in before saving. **Voice privacy** lets the speaker withdraw consent across the room. New playback links stop, the text stays, and an existing link may work for up to one minute. This [two-account test](../../../TESTING.md#private-voice-notes) used a synthetic microphone and live private storage.

![Local preview and the withdrawal control in a shared room](voice.jpg)
