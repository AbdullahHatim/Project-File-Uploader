const Folder = require('../models/Folder');
const Share = require('../models/Share');

exports.showShareForm = async (req, res) => {
  const { folderId } = req.params;
  try {
    const folder = await Folder.findUnique(folderId, req.user.id);

    if (!folder) {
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
    const folder = await Folder.findUnique(folderId, req.user.id);

    if (!folder) {
      return res.status(404).send('Folder not found');
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + parseInt(duration));

    const share = await Share.create({
      folderId: folder.id,
      expiresAt,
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
    const share = await Share.findUnique(shareId, {
      folder: {
        include: {
          files: true,
          children: true,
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
    const shares = await Share.findMany(
      {
        folder: {
          userId: req.user.id,
        },
      },
      {
        folder: true,
      },
      {
        createdAt: 'desc',
      }
    );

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
