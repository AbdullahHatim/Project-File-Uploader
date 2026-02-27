const prisma = require('../config/db');

exports.showShareForm = async (req, res) => {
  const { folderId } = req.params;
  try {
    const folder = await prisma.folder.findUnique({
      where: { id: parseInt(folderId) },
    });

    if (!folder || folder.userId !== req.user.id) {
      return res.status(404).send('Folder not found');
    }

    res.render('share-form', { folder, user: req.user });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
};

exports.generateShareLink = async (req, res) => {
  const { folderId } = req.params;
  const { duration } = req.body; // duration in days

  try {
    const folder = await prisma.folder.findUnique({
      where: { id: parseInt(folderId) },
    });

    if (!folder || folder.userId !== req.user.id) {
      return res.status(404).send('Folder not found');
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parseInt(duration));

    const share = await prisma.share.create({
      data: {
        folderId: folder.id,
        expiresAt,
      },
    });

    const shareUrl = `${req.protocol}://${req.get('host')}/share/${share.id}`;
    res.render('share-result', { shareUrl, expiresAt, user: req.user });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
};

exports.viewSharedFolder = async (req, res) => {
  const { shareId } = req.params;

  try {
    const share = await prisma.share.findUnique({
      where: { id: shareId },
      include: {
        folder: {
          include: {
            files: true,
            children: true,
          },
        },
      },
    });

    if (!share) {
      return res.status(404).send('Share link not found');
    }

    if (new Date() > share.expiresAt) {
      return res.status(410).send('Share link has expired');
    }

    res.render('public-share', { folder: share.folder });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
};

exports.listMyShares = async (req, res) => {
  try {
    const shares = await prisma.share.findMany({
      where: {
        folder: {
          userId: req.user.id,
        },
      },
      include: {
        folder: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.render('my-shares', { 
      shares, 
      user: req.user,
      protocol: req.protocol,
      host: req.get('host')
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error');
  }
};
