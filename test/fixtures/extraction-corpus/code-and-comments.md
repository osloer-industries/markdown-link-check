# Code blocks and comments must not leak links

Fenced backticks with info string:

```javascript
[hidden](https://code.test/fenced-backtick)
<a href="https://code.test/html-in-fence">
```

Fenced tildes:

~~~
[hidden](https://code.test/fenced-tilde)
~~~

Indented code block:

    [hidden](https://code.test/indented)

Inline code: `[hidden](https://code.test/inline)` keeps only outside links.

[Visible after code](https://code.test/visible)

Single-line HTML comment: <!-- <a href="https://code.test/comment-single"> -->

Multiline HTML comment:

<!--
<a href="https://code.test/comment-multi">
<img src="https://code.test/comment-img.png">
-->

[After comments](https://code.test/after-comments)

HTML comment in markdown flow with visible tag after:

<!-- markdown-link-check-disable -->
[Should still extract when checking disabled regions later](https://code.test/extract-anyway)
<!-- markdown-link-check-enable -->