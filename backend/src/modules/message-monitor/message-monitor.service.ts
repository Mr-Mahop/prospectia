import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class MessageMonitorService {
  private readonly logger = new Logger(MessageMonitorService.name);
  private readonly claude: Anthropic;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.claude = new Anthropic({ apiKey: this.config.get<string>('ANTHROPIC_API_KEY') });
  }

  async analyzeMessage(params: {
    userId: string; platform: string; senderName: string;
    senderProfileUrl: string; messageText: string; postUrl?: string;
  }) {
    const sentiment = await this.detectInterest(params.messageText);
    const msg = await this.prisma.interestedMessage.create({
      data: {
        userId: params.userId,
        platform: params.platform,
        senderName: params.senderName,
        senderProfileUrl: params.senderProfileUrl,
        messageText: params.messageText,
        postUrl: params.postUrl,
        sentimentScore: sentiment.score,
        isInterested: sentiment.isInterested,
      },
    });
    this.logger.log(`Message analyse - interet: ${sentiment.isInterested}`);
    return { message: msg, sentiment };
  }

  private async detectInterest(text: string) {
    try {
      const message = await this.claude.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        messages: [{
          role: 'user',
          content: `Analyse ce message: "${text}"\nReponds UNIQUEMENT avec: {"score": 0.0, "isInterested": false, "reason": ""}`,
        }],
      });
      const content = message.content[0];
      if (content.type !== 'text') return { score: 0, isInterested: false };
      return JSON.parse(content.text);
    } catch {
      return { score: 0, isInterested: false };
    }
  }

  async getInterestedMessages(userId: string) {
    return this.prisma.interestedMessage.findMany({
      where: { userId, isInterested: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(messageId: string) {
    await this.prisma.interestedMessage.update({ where: { id: messageId }, data: { isRead: true } });
    return { success: true };
  }
}
