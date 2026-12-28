# Raw HTML link extraction

<a href="https://html.test/double">double quotes</a>

<a href='https://html.test/single'>single quotes</a>

<a href=https://html.test/unquoted>unquoted</a>

<A HREF="https://html.test/mixed-case">mixed case</A>

<a data-href="https://html.test/wrong" href="https://html.test/right">prefer href</a>

<link href="/html.test/style.css">

<img src="https://html.test/picture.png" alt="pic">

<area href="https://html.test/area-map">

<source src="https://html.test/video.mp4">

<video src="https://html.test/clip.webm"></video>

<a href="https://html.test/entities?a=1&amp;b=2&#47;c">entities</a>

Malformed but scannable:

<a href="https://html.test/multiline
continued">multiline attribute value

<a href=>empty-href-should-skip</a>

<a>no href</a>

Tag-like text in prose: 3 < 4 and 5 > 2