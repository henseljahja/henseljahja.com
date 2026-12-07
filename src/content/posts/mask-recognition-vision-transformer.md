---
title: The paper I wrote before I worked in payments
description: In 2022 I trained Vision Transformers to tell whether a face mask is worn correctly. Here is what the results showed, what the paper left out, and what I'd do differently now.
date: 2026-12-21
tags: [engineering]
draft: true
---

Before I built payment systems, I spent my last year at Universitas Brawijaya teaching a model to look at a face and decide whether the mask on it was worn properly. The result is a preprint on arXiv, [Mask Usage Recognition using Vision Transformer with Transfer Learning and Data Augmentation](https://arxiv.org/abs/2203.11542), written with Novanto Yudistira and Sutrisno and posted in March 2022.

I haven't trained a vision model since. But I reread the paper recently, and it holds up in some places and makes me wince in others. Both are worth writing down.

## The problem

It was the middle of the pandemic. Masks only work when they cover the nose and mouth, and one study we cited found that only about 23% of people wore them correctly. A camera that can tell "wearing a mask" from "wearing a mask under the nose" is more useful than one that only detects a mask.

So the task was a four-way classification:

- mask worn correctly
- mask on the chin only
- mask covering mouth and chin, nose exposed
- mask covering nose and mouth, chin exposed

## The data

We used MaskedFace-Net: 137,016 face images at 1024 by 1024 pixels, split 80% for training, 10% for validation and 10% for testing. Earlier work on this problem had used much smaller sets, which was the main reason we picked it.

## What we compared

The Vision Transformer (ViT) was about a year old at the time. The question was whether it would beat a standard convolutional network on this task, and how much two common tricks would help:

- **Transfer learning.** Start from weights already trained on ImageNet-21k, a far bigger and more general image set, then continue training on masks.
- **Data augmentation.** Randomly distort the training images (RandAugment) so the model sees more variety.

We trained three sizes of ViT (Base-16 at 86 million parameters, Large-16 at 307 million and Huge-14 at 632 million) and two ResNets as the baseline. Everything ran for 20 epochs with SGD, a learning rate of 0.03 and a batch size of 64, on a single RTX 8000.

## The results

With transfer learning and augmentation both on, test accuracy came out like this:

| Model | Test accuracy |
|---|---|
| ViT Huge-14 | 95.3% |
| ViT Large-16 | 92.9% |
| ViT Base-16 | 82.0% |
| ResNet-152 | 79.7% |
| ResNet-50 | 55.3% |

The biggest transformer won by a wide margin, and the smallest transformer still beat the biggest ResNet.

Transfer learning mattered. For Huge-14, starting from ImageNet-21k weights lifted test accuracy from 93.5% to 95.3%, and training accuracy from 81.7% to 96.0%.

Augmentation did not. With and without it, Huge-14 scored the same 93.5% on the test set. The paper's title promises both techniques, and only one of them moved the number.

## What the models were looking at

The part I still like best is the Grad-CAM figure. Grad-CAM draws a heat map over the image showing which pixels pushed the model towards its answer.

The transformer's attention sat on the mask itself, across the whole of it. For the chin-only class, it moved to the exposed face. ResNet-152 looked at the nose and mouth area behind the mask, or at nothing in particular.

That told me more than the accuracy table did. A model can reach a decent score while looking at the wrong thing, and it will fail the day the wrong thing changes. Seeing where the model looks is the cheapest check I know for that.

## What the paper left out

Rereading it four years later, three things stand out.

**The masks are not real.** MaskedFace-Net was built by placing mask images onto photos of faces. A model that scores 95% on generated masks has not been shown to work on a photo from a real camera, in bad light, with a patterned cloth mask. We never tested that.

**One class was much weaker.** Per-class accuracy for the best model ranged from 96.8% for a correct mask down to 81.4% for "nose and mouth covered, chin exposed", which the model confused with a correct mask about 16% of the time. That is an understandable mistake, since the two look alike. But a single headline number hides it, and that class is one in four.

**There is no limitations section.** The paper reports what worked and stops. It doesn't say how results vary between runs, and the tables have small inconsistencies I can no longer explain.

## What I took into payments

I build fraud detection now, with rules and not vision models. The habits carried over anyway:

1. **Start from something already trained, or already written.** Transfer learning beat training from scratch. In fraud, a short list of well-understood rules beats a clever model with no labelled history.
2. **Look at each class, not the average.** A fraud system that is 99% accurate overall can still miss most of the fraud, because fraud is the rare class.
3. **Check what the system is reacting to.** Grad-CAM for a model, a written reason for a rule. If nobody can say why it fired, don't trust it.
4. **Test on data that looks like production.** Generated masks are not street photos. Last month's clean transactions are not next month's attack.

## If I did it again

I'd collect a few thousand real photos and report accuracy on those next to the benchmark number. I'd drop the augmentation claim or explain why it changed nothing. And I'd write the limitations section first, because it's the part a reader can use.

The paper is [on arXiv](https://arxiv.org/abs/2203.11542) if you want the full tables.
