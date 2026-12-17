---
title: All blocks
description: Every content block, with the Markdown that makes it.
permalink: /blocks/
layout: layout.njk
---

# All blocks

Each block is written between `:::` lines. A fence must have a blank line before it. The build reports a fence that does not, with the file and line.

## Columns

`::: columns` is two columns. `::: column` starts the next one, and a bare `:::` ends the row.

```
::: columns
### Left

Text in the first column.

::: column

### Right

Text in the second column.
:::
```

::: columns
### Left

Text in the first column.

::: column

### Right

Text in the second column.
:::

### Three, four and five columns

`::: columns 3` is a row of cards. `::: columns 4` and `::: columns 5` are narrower rows.

```
::: columns 3
### One

First card.

::: column

### Two

Second card. [A link that opens in a new tab](https://example.invalid/){target=_blank}

::: column

### Three

Third card.
:::
```

::: columns 3
### One

First card.

::: column

### Two

Second card. [A link that opens in a new tab](https://example.invalid/){target=_blank}

::: column

### Three

Third card.
:::

::: columns 5
#### A

One.

::: column

#### B

Two.

::: column

#### C

Three.

::: column

#### D

Four.

::: column

#### E

Five.
:::

### A sand column

`::: column sand` gives that column the sand background.

```
::: columns
### Plain

A plain column.

::: column sand

### Sand

A sand column.
:::
```

::: columns
### Plain

A plain column.

::: column sand

### Sand

A sand column.
:::

## Band

`::: band` is a full-width band.

```
::: band
## A band

Text inside the band.
:::
```

::: band
## A band

Text inside the band.
:::

## Block classes

A fence or an image can take a class that the site declares in `assets/css/block-classes.css`. The class is written after the block's name, and an `#id` or a column count can stay where it was. A class the file does not declare is not written.

```
::: band .highlight
## A highlighted band

Text inside the band.
:::

![A photo](/assets/photo.svg){class=rounded}
```

::: band .highlight
## A highlighted band

Text inside the band.
:::

## Sand rows

`::: sand file` is a sand row with an icon. The icon is `file`, `list`, `image` or `archive`.

```
::: sand file
### A document

Text beside a file icon.
:::
```

::: sand file
### A document

Text beside a file icon.
:::

::: sand list
### A list

Text beside a list icon.
:::

::: sand image
### An image

Text beside an image icon.
:::

::: sand archive
### An archive

Text beside an archive icon.
:::

## Table

`::: table Title` is a two-cell table. Each line is `Label | Value`.

```
::: table Core standards
AES70-1 | Framework
AES70-2 | Class structure
AES70-3 | Protocol for IP networks
:::
```

::: table Core standards
AES70-1 | Framework
AES70-2 | Class structure
AES70-3 | Protocol for IP networks
:::

## Faqs

`::: faqs` turns each `###` question into a disclosure. Opening one closes the others.

```
::: faqs
### What is a content block?

A piece of a page an editor writes in Markdown.

### Why do the blocks close each other?

So a page of questions stays short.
:::
```

::: faqs
### What is a content block?

A piece of a page an editor writes in Markdown.

### Why do the blocks close each other?

So a page of questions stays short.
:::

## Button

`::: button /address/` is a button link. The next line is its label.

```
::: button /guide/
Read the guide
:::
```

::: button /guide/
Read the guide
:::
